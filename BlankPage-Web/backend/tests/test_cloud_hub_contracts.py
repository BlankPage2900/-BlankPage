"""Offline synthetic checks. No application, filesystem store or provider."""
from dataclasses import replace
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from memories.frank import FrankMemoryStore, FrankScope, require_current_scope


class FakeStore:
    def __init__(self, grant: FrankScope):
        self.current = grant
        self.facts = {(grant, "one"): "synthetic"}
        self.requests = []

    def read(self, scope, fact_id):
        require_current_scope(scope, self.current)
        return self.facts.get((scope, fact_id))

    def correct(self, scope, fact_id, value):
        if self.read(scope, fact_id) is None:
            raise PermissionError
        self.facts[scope, fact_id] = value

    def request_removal(self, scope, fact_id):
        if self.read(scope, fact_id) is None:
            raise PermissionError
        self.requests.append((scope, fact_id))


class ContractTests(unittest.TestCase):
    def setUp(self):
        self.scope = FrankScope("user-a", "binding-a", "1", "topic", "learning", "1")
        self.fake = FakeStore(self.scope)
        self.store: FrankMemoryStore = self.fake

    def test_inspect_correct_and_request_only(self):
        self.assertEqual(self.store.read(self.scope, "one"), "synthetic")
        self.store.correct(self.scope, "one", "edited")
        self.store.request_removal(self.scope, "one")
        self.assertEqual(self.fake.requests, [(self.scope, "one")])
        self.assertEqual(self.store.read(self.scope, "one"), "edited")

    def assert_denied(self, scope):
        with self.assertRaises(PermissionError):
            self.store.read(scope, "one")
        with self.assertRaises(PermissionError):
            self.store.correct(scope, "one", "changed")
        with self.assertRaises(PermissionError):
            self.store.request_removal(scope, "one")
        self.assertEqual(self.fake.facts, {(self.scope, "one"): "synthetic"})
        self.assertFalse(self.fake.requests)

    def test_mismatched_scope(self):
        for field in FrankScope.__dataclass_fields__:
            with self.subTest(field=field):
                self.assert_denied(replace(self.scope, **{field: "other"}))

    def test_incomplete_scope(self):
        for field in FrankScope.__dataclass_fields__:
            with self.subTest(field=field), self.assertRaises(ValueError):
                replace(self.scope, **{field: " "})

    def test_no_current_grant(self):
        self.fake.current = None
        self.assert_denied(self.scope)

    def test_stale_work_after_reconnect_or_consent_change(self):
        for field in ("binding_revision", "consent_revision"):
            self.fake.current = replace(self.scope, **{field: "2"})
            self.assert_denied(self.scope)

    def test_unrelated_ids_do_not_resolve(self):
        for key in ("diary/event", "miru/one", "other-user/one"):
            self.assertIsNone(self.store.read(self.scope, key))
            with self.assertRaises(PermissionError):
                self.store.correct(self.scope, key, "changed")


if __name__ == "__main__":
    unittest.main()
