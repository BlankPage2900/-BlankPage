"""Only synthetic fixtures in an isolated, temporary data root."""
from dataclasses import replace
from datetime import datetime, timedelta, timezone
import hashlib
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engineering_projects import create_project
from engineering_data import upload_dataset
from engineering_storage import project_storage_path
from retention_review import (Copy, ReviewDiary, coverage, interval, preview,
                              project_inventory, recheck, restore_allowed)


class ReviewTests(unittest.TestCase):
    def setUp(self):
        self.start = datetime(2026, 1, 28, tzinfo=timezone.utc)
        self.end = self.start + timedelta(days=10)
        self.item = Copy("a", "p", "sample", "v1", "a"*64, "temporary", self.start, True, False)

    def review(self, *items, important=()):
        return preview("a", "p", items, important, anchor=self.start, number=0, now=self.end)

    def test_real_store_synthetic_users(self):
        with tempfile.TemporaryDirectory() as root, patch.dict(os.environ, BLANKPAGE_DATA_ROOT=root):
            raw = b"x,y\r\n001,2\r\n"
            for owner in ("a", "b"):
                project = create_project(owner, "Same")["project_id"]
                upload_dataset(owner, project, "same.csv", raw)
                folder = project_storage_path(owner, project)
                for name in ("test.csv.bak", "unknown.tmp", "graph_"+"a"*24+".png"):
                    (folder / name).write_bytes(b"synthetic")
                before = {f.name: f.read_bytes() for f in folder.iterdir()}
                copies = project_inventory(owner, project)
                self.assertEqual({c.kind for c in copies}, {"processed", "backup", "unknown", "graph"})
                self.assertTrue(all(c.owner == owner for c in copies))
                processed = next(c for c in copies if c.kind == "processed")
                self.assertTrue(processed.verified())
                self.assertNotEqual(processed.digest, hashlib.sha256(raw).hexdigest())
                self.assertEqual(before, {f.name: f.read_bytes() for f in folder.iterdir()})
                with self.assertRaises(PermissionError):
                    project_inventory("a" if owner == "b" else "b", project)
                args = dict(anchor=self.start, number=0, now=self.end)
                self.assertFalse(preview(owner, project, copies, (), **args).candidates)
                with self.assertRaises(ValueError):
                    preview(owner, project, copies, [processed.asset], **args)
                next(folder.glob("*.csv")).write_bytes(b"drift")
                self.assertFalse(any(c.verified() for c in project_inventory(owner, project)))

    def test_boundaries(self):
        self.assertEqual(interval(self.start, 1)[0], self.end)
        for stamp, count in ((self.start, 1), (self.end, 0),
                             (self.end - timedelta(microseconds=1), 1),
                             (None, 0), (self.start.replace(tzinfo=None), 0)):
            self.assertEqual(len(self.review(replace(self.item, created=stamp)).candidates), count)
        with self.assertRaises(ValueError):
            interval(self.start.replace(tzinfo=None), 0)
        with self.assertRaises(ValueError):
            preview("a","p",(),(),anchor=self.start,number=0,now=self.start)

    def test_scope_and_reference(self):
        for field in ("owner", "project"):
            with self.assertRaises(PermissionError):
                self.review(replace(self.item, **{field:"other"}))
        for change in (dict(referenced=True), dict(referenced=None), dict(temporary=False),
                       dict(kind="backup"), dict(digest="")):
            self.assertFalse(self.review(replace(self.item, **change)).candidates)
        with self.assertRaises(ValueError):
            self.review(self.item, self.item)

    def test_original_bytes(self):
        from retention_review import verify_pair
        a, b = b"001", b"1"
        original = replace(self.item,kind="original",digest=hashlib.sha256(a).hexdigest())
        processed = replace(self.item,kind="processed",digest=hashlib.sha256(b).hexdigest())
        def check(owner, second, raw):
            return verify_pair(owner,"p",original,second,original_bytes=raw,processed_bytes=b)
        self.assertTrue(check("a",processed,a))
        self.assertFalse(check("a",processed,b))
        self.assertFalse(check("a",processed,None))
        self.assertFalse(check("b",processed,a))
        self.assertFalse(check("a",replace(processed,asset="other"),a))

    def test_pair_and_stop(self):
        a, b = (replace(self.item, kind=k) for k in ("original", "processed"))
        old = self.review(a,b,important=["sample"])
        self.assertEqual(len(old.protected),2)
        self.assertFalse(old.candidates)
        recheck(old, self.review(b,a,important=["sample"]))
        for change in (dict(version="v2"),dict(digest="b"*64)):
            with self.assertRaises(ValueError):
                recheck(old, self.review(a,replace(b,**change),important=["sample"]))
        with self.assertRaises(ValueError):
            recheck(old, self.review(a,b))
        with self.assertRaises(ValueError):
            self.review(a,important=["sample"])

    def test_diary(self):
        log = ReviewDiary()
        review = self.review(self.item)
        for _ in range(2):
            log.begin(review,self.start)
            log.finish(review,self.end,"previewed")
        self.assertEqual(len(log.records("a","p")),1)
        self.assertFalse(log.records("b","p"))
        self.assertNotIn("sample",str(log.records("a","p")))
        with self.assertRaises(ValueError):
            log.finish(review,self.end,"unexpected private text")
        with self.assertRaises(ValueError):
            log.finish(review,self.end,"failed")

    def test_dry_run_only(self):
        from retention_review import Rehearsal, SimulationGrant
        run = Rehearsal()
        review = self.review(self.item, replace(self.item, asset="second"))
        changed = self.review(self.item)
        grant = SimulationGrant(review.scope, review.fingerprint, self.end+timedelta(days=1), "trash")
        run.publish_preview(review)
        for invalid in (None, replace(grant,revoked=True), replace(grant,action="erase"),
                        replace(grant,expires=self.end), replace(grant,scope=("b","p"))):
            self.assertEqual(run.simulate(review,invalid,self.end,()),("no-authority",0))
        run.publish_preview(changed)
        self.assertEqual(run.simulate(review,grant,self.end,()),("stale",0))
        run.publish_preview(review)
        self.assertEqual(run.simulate(review,grant,self.end,[review,changed]),("stopped",1))
        self.assertEqual(run.simulate(review,grant,self.end,[review]*4),("reconcile",0))
        fresh = Rehearsal()
        fresh.publish_preview(review)
        self.assertEqual(fresh.simulate(review,grant,self.end,[review]*4),("simulated",2))

    def test_evidence(self):
        for status in ("accepted","requested","pending","unknown","uncontrolled","trashed","failed"):
            self.assertNotEqual(coverage(["erased",status]),"listed-copies-erased")
        self.assertEqual(coverage([]),"unknown")
        self.assertEqual(coverage(["erased","erased"]),"listed-copies-erased")
        removed = {(self.item.identity,self.item.version)}
        self.assertFalse(restore_allowed(self.item,removed=removed,evidence_complete=True))
        self.assertFalse(restore_allowed(self.item,removed=None,evidence_complete=True))
        self.assertFalse(restore_allowed(self.item,removed=set(),evidence_complete=False))
        self.assertTrue(restore_allowed(self.item,removed=set(),evidence_complete=True))


if __name__ == "__main__":
    unittest.main(verbosity=2)
