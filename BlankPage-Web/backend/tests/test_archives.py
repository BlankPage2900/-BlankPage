"""BP-08. Synthetic data, current Windows identity, no external service."""
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from datetime import datetime, timezone

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engineering_projects import create_project
from engineering_data import upload_dataset, get_dataset
from engineering_archive import ArchiveUnavailable, read_pair
from engineering_store import connect
from engineering_storage import project_storage_path
from retention_review import project_inventory, preview
from api import projects


class Archives(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.enterContext(patch.dict(os.environ, BLANKPAGE_DATA_ROOT=root.name))
        self.project = create_project("a", "project")["project_id"]
        self.raw = b"name,value\r\nsynthetic,001\r\n"

    def upload(self, important=True):
        return upload_dataset("a",self.project,"fixture.csv",self.raw,important=important)["dataset_id"]

    def status(self, asset):
        request = type("Request", (), {"path_params":{"dataset_id":asset}})()
        with patch.object(projects,"owned_project",return_value=("a",self.project,{})):
            return json.loads(projects.inspect_dataset(request).body)["archive"]

    def test_default(self):
        asset = self.upload(False)
        self.assertEqual(self.status(asset),"none")
        with connect() as db:
            self.assertFalse(db.execute("SELECT 1 FROM engineering_archives").fetchone())

    def test_abort(self):
        with patch("engineering_archive._crypt",side_effect=ArchiveUnavailable()):
            with self.assertRaises(ArchiveUnavailable):
                self.upload()
        with patch("engineering_archive.read_pair",return_value=(b"wrong",b"wrong")), \
                patch("engineering_archive._crypt",return_value=b"synthetic"):
            with self.assertRaises(ArchiveUnavailable):
                self.upload()
        with connect() as db:
            for table in ("engineering_datasets","engineering_archives","engineering_dataset_history"):
                self.assertFalse(db.execute("SELECT 1 FROM "+table).fetchone())
        self.assertFalse(list(project_storage_path("a",self.project).iterdir()))

    @unittest.skipUnless(sys.platform == "win32","DPAPI")
    def test_roundtrip(self):
        asset = self.upload()
        working = Path(get_dataset("a",asset)["file_path"])
        sealed = working.read_bytes()
        self.assertNotIn(b"synthetic",sealed)
        with connect() as db:
            processed = read_pair(db,"a",self.project,asset)[1]
        self.assertNotEqual(sealed,processed)
        self.assertNotEqual(processed,self.raw)
        self.assertEqual(self.status(asset),"verified")
        with connect() as db:
            self.assertEqual(read_pair(db,"a",self.project,asset),(self.raw,processed))
            for owner, project in (("b",self.project),("a","other")):
                with self.assertRaises(ArchiveUnavailable):
                    read_pair(db,owner,project,asset)
            for blob in db.execute("SELECT original,processed FROM engineering_archives").fetchone():
                self.assertNotIn(b"synthetic",blob)
        copies = project_inventory("a",self.project)
        review = preview("a",self.project,copies,(),anchor=datetime(2025,1,1,tzinfo=timezone.utc),
                         number=0,now=datetime(2026,1,1,tzinfo=timezone.utc))
        self.assertEqual(len(review.protected),2)
        self.assertFalse(review.candidates)
        working.write_bytes(b"x,y\n3,4\n")
        with connect() as db:
            self.assertEqual(read_pair(db,"a",self.project,asset),(self.raw,processed))

    @unittest.skipUnless(sys.platform == "win32","DPAPI")
    def test_damage(self):
        asset = self.upload()
        for sql in ("UPDATE engineering_archives SET original=processed",
                    "DELETE FROM engineering_archives"):
            with connect() as db:
                db.execute(sql)
            self.assertEqual(self.status(asset),"unverified")
            with self.assertRaises(ValueError):
                project_inventory("a",self.project)


if __name__ == "__main__":
    unittest.main(verbosity=2)
