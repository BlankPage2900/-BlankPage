"""Offline checks for schema drift, course parity and independent release evidence."""
import csv
import json
from pathlib import Path
import re
import sys
import unittest

backend = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(backend))
import learning_curriculum


class Baseline(unittest.TestCase):
    def test_schema(self):
        catalog = backend.parents[1] / "docs/engineering-blueprint/bp-07/assets.csv"
        with catalog.open(encoding="utf8", newline="") as stream:
            entries = list(csv.DictReader(stream))
        self.assertEqual(len(entries), len({r["location"] for r in entries}))
        indexed = {r["location"].split("/")[-1]:r for r in entries}
        for file in ("engineering_store.py","learning_memory.py","api/session.py"):
            source = (backend / file).read_text(encoding="utf8")
            tables = re.findall(r'CREATE TABLE IF NOT EXISTS (\w+)\s*\((.*?)\)(?=;|""")', source, re.S)
            self.assertTrue(tables)
            for name, fields in tables:
                self.assertIn(name,indexed)
                self.assertIn(indexed[name]["principal"],fields)
                if name == "engineering_archives":
                    self.assertEqual(indexed[name]["classification"], "protected")
                else:
                    self.assertIn(indexed[name]["classification"], ("review", "operational"))

    def test_frank_course(self):
        source = (backend.parent / "frontend/src/curriculum.ts").read_text(encoding="utf8")
        curriculum = json.loads(source.split(" = ",1)[1].split(" as const")[0])
        for field in ("COURSE_TITLE","COURSE_INTRO","CHAPTERS"):
            self.assertEqual(curriculum[field],json.loads(json.dumps(getattr(learning_curriculum,field))))
        self.assertEqual(list(curriculum["CHAPTERS"]),list(learning_curriculum.CHAPTERS))

    def test_publication_hold(self):
        root = backend.parents[1] / "docs/engineering-blueprint"
        with (root / "release-review.csv").open(encoding="utf8", newline="") as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual([r["id"] for r in rows], [f"BP-{i:02}" for i in range(1,23)])
        for row in rows:
            self.assertEqual(row["release"], "hold")
            self.assertTrue(row["missing"] and row["rollback"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
