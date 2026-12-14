"""Run with python -I -B. All records are synthetic and scoped to a temporary root."""
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from datetime import datetime, timezone, timedelta
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import review_diary as diary
from engineering_projects import create_project
from engineering_store import connect
from engineering_data import upload_dataset
from retention_review import Copy
from review_evidence import Result, reconcile, recovery_filter


class DiaryTests(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.enterContext(patch.dict(os.environ, BLANKPAGE_DATA_ROOT=root.name))
        self.now = datetime(2026,1,14,tzinfo=timezone.utc)
        self.clock = self.enterContext(patch.object(diary, "_now",return_value=self.now))
        self.p = create_project("alpha","private-marker")["project_id"]
        self.scope = "alpha", self.p
        self.cycle = dict(anchor=self.now-timedelta(days=11),number=0)

    def test_restart_and_scope(self):
        event, result = diary.prepare(*self.scope, **self.cycle)
        self.assertEqual(diary.current(*self.scope, **self.cycle),(event,result))
        self.assertEqual(diary.recent_events(*self.scope)[0]["state"],"previewed")
        with self.assertRaises(PermissionError):
            diary.recent_events("beta",self.p)
        self.clock.return_value += timedelta(days=10)
        self.assertFalse(diary.recent_events(*self.scope))
        with self.assertRaises(ValueError):
            diary.current(*self.scope, **self.cycle)

    def test_interrupted_and_superseded(self):
        _, previous = diary.prepare(*self.scope, **self.cycle)
        stale = diary._begin(*self.scope,previous.cycle[0],self.now)
        with self.assertRaises(ValueError):
            diary.current(*self.scope, **self.cycle)
        last = diary.prepare(*self.scope, **self.cycle)
        with self.assertRaises(ValueError):
            diary._finish(*self.scope,stale,self.now,previous)
        self.assertEqual(diary.current(*self.scope, **self.cycle),last)

    def test_concurrent(self):
        _, review = diary.prepare(*self.scope, **self.cycle)
        with ThreadPoolExecutor(max_workers=2) as pool:
            ids = list(pool.map(lambda _:diary._begin(*self.scope,review.cycle[0],self.now),range(2)))
        winners = []
        for event in ids:
            try:
                diary._finish(*self.scope,event,self.now,review)
                winners.append(event)
            except ValueError:
                pass
        self.assertEqual(winners,[diary.current(*self.scope, **self.cycle)[0]])

    def test_failure_redacted(self):
        with patch.object(diary,"project_inventory",side_effect=RuntimeError("private-marker")):
            with self.assertRaises(RuntimeError):
                diary.prepare(*self.scope, **self.cycle)
        rows = diary.recent_events(*self.scope)
        self.assertEqual(rows[0]["state"],"failed")
        self.assertNotIn("private-marker",str(rows))
        with self.assertRaises(ValueError):
            diary.current(*self.scope, **self.cycle)

    def test_schedule_month_boundary_and_retry(self):
        with self.assertRaises(ValueError):
            diary.ReviewSchedule.from_iso("2026-01-25T00:00:00")
        schedule = diary.ReviewSchedule.from_iso("2026-01-25T08:00:00+08:00")
        end = datetime(2026, 2, 4, tzinfo=timezone.utc)
        self.clock.return_value = end - timedelta(microseconds=1)
        self.assertEqual(schedule.catch_up(*self.scope, first=0), [])
        self.clock.return_value = end
        first = schedule.catch_up(*self.scope, first=0)
        self.assertEqual(first[0][2].cycle[1], end.isoformat())
        self.assertEqual(schedule.catch_up(*self.scope, first=0), first)
        self.clock.return_value += timedelta(days=30)
        batch = schedule.catch_up(*self.scope, first=1, limit=2)
        self.assertEqual([entry[0] for entry in batch], [1, 2])
        self.assertEqual(batch[0][2].cycle[1], batch[1][2].cycle[0])
        self.assertEqual(len(schedule.catch_up(*self.scope, first=3)), 1)

    @unittest.skipUnless(sys.platform == "win32", "DPAPI")
    def test_expiry_preserves_other_owner_and_protected_files(self):
        other = ("beta", create_project("beta", "private-marker")["project_id"])
        for scope in (self.scope, other):
            upload_dataset(*scope, "same.csv", b"x,y\n1,2\n", important=True)
            diary.prepare(*scope, **self.cycle)
        before = [diary.project_inventory(*scope) for scope in (self.scope, other)]
        self.clock.return_value += timedelta(days=10) - timedelta(microseconds=1)
        self.assertEqual(diary.expire_events(*self.scope), 0)
        latest = diary.prepare(*self.scope, **self.cycle)
        self.clock.return_value += timedelta(microseconds=1)
        with self.assertRaises(PermissionError):
            diary.expire_events("beta", self.p)
        self.assertEqual(diary.expire_events(*self.scope), 1)
        self.assertEqual(diary.expire_events(*self.scope), 0)
        self.assertEqual(diary.current(*self.scope, **self.cycle), latest)
        with connect() as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM engineering_review_diary").fetchone()[0], 2)
        self.assertEqual(diary.expire_events(*other), 1)
        self.assertEqual(before, [diary.project_inventory(*scope) for scope in (self.scope, other)])

    def test_clock_rollback_after_completion(self):
        event, result = diary.prepare(*self.scope, **self.cycle)
        self.clock.return_value = self.now - timedelta(microseconds=1)
        self.assertEqual(diary.recent_events(*self.scope), [])
        with self.assertRaises(ValueError):
            diary.current(*self.scope, **self.cycle)
        self.clock.return_value = self.now
        self.assertEqual(diary.current(*self.scope, **self.cycle), (event, result))

    def test_local_derivation_invalidates_preview(self):
        parent, child = [
            upload_dataset(*self.scope, name, raw)["dataset_id"]
            for name, raw in (("first.csv", b"a,b\n1,2\n"), ("second.csv", b"a,b\n3,4\n"))
        ]
        diary.prepare(*self.scope, **self.cycle)
        with connect() as db:
            db.execute("UPDATE engineering_datasets SET source_dataset_id=? WHERE dataset_id=?",
                       (parent, child))
        with self.assertRaises(ValueError):
            diary.current(*self.scope, **self.cycle)
        _, result = diary.prepare(*self.scope, **self.cycle)
        self.assertFalse(result.candidates)
        self.assertEqual({row[0][2]: row[1] for row in result.excluded},
                         {parent: "reference", child: "classification"})

    @unittest.skipUnless(sys.platform == "win32", "DPAPI")
    def test_archive_damage_blocks_reuse_and_records_failure(self):
        asset = upload_dataset(*self.scope, "important.csv", b"a,b\n1,2\n",
                               important=True)["dataset_id"]
        _, review = diary.prepare(*self.scope, **self.cycle)
        self.assertEqual({entry[0][3] for entry in review.protected}, {"original", "processed"})
        self.assertFalse(review.candidates)
        with connect() as db:
            db.execute("UPDATE engineering_archives SET original=processed WHERE dataset_id=?", (asset,))
        for operation in (diary.current, diary.prepare):
            with self.assertRaises(ValueError):
                operation(*self.scope, **self.cycle)
        self.assertCountEqual([row["state"] for row in diary.recent_events(*self.scope)],
                              ["previewed", "failed"])

    def test_changed_inventory(self):
        diary.prepare(*self.scope, **self.cycle)
        upload_dataset(*self.scope,"private-marker.csv",b"a,b\n1,2\n")
        with self.assertRaises(ValueError):
            diary.current(*self.scope, **self.cycle)
        _, review = diary.prepare(*self.scope, **self.cycle)
        self.assertFalse(review.candidates)
        with connect() as db:
            self.assertNotIn("private-marker",db.execute("SELECT manifest FROM engineering_previews").fetchone()[0])
            db.execute("UPDATE engineering_previews SET manifest='[]'")
        with self.assertRaises(ValueError):
            diary.current(*self.scope, **self.cycle)


class EvidenceTests(unittest.TestCase):
    item = Copy("a","p","item","v1","a"*64,"processed")

    def test_receipts(self):
        c = self.item
        expected = [(c,"local"),(c,"provider")]
        result = Result(c.identity,c.version,"local","erased","readback")
        remote = replace(result,location="provider")
        for reports in ([result],[result,result],[result,replace(remote,receipt="")],
                        [result,replace(remote,state="accepted")],[result,replace(remote,version="v0")]):
            self.assertNotEqual(reconcile(expected,reports),"listed-copies-erased")
        self.assertEqual(reconcile(expected,[result,remote]),"listed-copies-erased")
        self.assertEqual(reconcile([(c,"uncontrolled")],[replace(result,location="uncontrolled")]),"incomplete")

    def test_replay(self):
        c = self.item
        alias = replace(c,asset="other")
        fresh = replace(c,version="v2",digest="b"*64)
        self.assertEqual(recovery_filter("a","p",[c,alias,fresh],removed=[c],complete=True),
                         ((fresh,),(c,alias)))
        with self.assertRaises(ValueError):
            recovery_filter("a","p",[fresh],removed=None,complete=True)
        with self.assertRaises(PermissionError):
            recovery_filter("b","p",[c],removed=[],complete=True)


if __name__ == "__main__":
    unittest.main(verbosity=2)
