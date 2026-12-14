"""Isolated BP-03 integration checks. Run directly with python -I -B."""
import asyncio
import json
from concurrent.futures import ThreadPoolExecutor
import os
from pathlib import Path
import secrets
import sys
import tempfile
import unittest
from unittest.mock import patch

from starlette.requests import Request

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from api import projects, session
from api.common import ApiError
from blankpage_shared.accounts import edit_accounts, register_user
import engineering_contributor as contributions
import engineering_data as data
import engineering_history as history
import engineering_permissions as permissions
from engineering_projects import create_project
from engineering_store import connect
from learning_memory import record_understanding, read_progress


class Boundaries(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        env = patch.dict(os.environ, BLANKPAGE_DATA_ROOT=root.name, MPLCONFIGDIR=root.name,
                         BLANKPAGE_PUBLIC_ORIGIN="http://localhost")
        env.start()
        self.addCleanup(env.stop)
        self.assertEqual(session.account_path().parent, Path(root.name).resolve())
        with edit_accounts(session.account_path()) as accounts:
            self.users = [register_user(accounts, name, secrets.token_urlsafe(24))
                          for name in ("Alpha", "Beta")]
        self.pairs = []
        for owner in self.users:
            for name in ("First", "Second"):
                project = create_project(owner, name)["project_id"]
                record = data.upload_dataset(owner, project, "same.csv", b"x,y\n1,2\n")
                self.pairs.append((owner, project, record["dataset_id"]))

    def test_owner_project_and_folder(self):
        for owner, project, dataset in self.pairs:
            for caller in self.users:
                if caller == owner:
                    self.assertEqual(projects.project_frame(caller, project, dataset)[1].shape, (1, 2))
                else:
                    with self.assertRaises(ApiError) as denied:
                        projects.project_frame(caller, project, dataset)
                    self.assertEqual(denied.exception.status, 404)
            for _, other, _ in self.pairs:
                if project != other:
                    with self.assertRaises(ApiError):
                        projects.project_frame(owner, other, dataset)
        a, _, first = self.pairs[0]
        b, _, last = self.pairs[-1]
        # Same bytes and digest in another owner's folder must still be rejected.
        other = data.get_dataset(b, last)
        with connect() as db:
            db.execute("UPDATE engineering_datasets SET file_path=? WHERE dataset_id=?",
                       (other["file_path"], first))
        with self.assertRaises(ValueError):
            data.load_dataset(a, first)

    def test_private_state(self):
        a, b = self.users
        task = history.create_task(a, self.pairs[0][1], "Tests", "Private")
        with self.assertRaises(PermissionError):
            history.get_task(task["task_id"], b)
        self.assertEqual(history.list_tasks(b), [])
        with self.assertRaises(PermissionError):
            contributions.get_contribution_history(a, requester_user_id=b)
        permissions.set_operation_permission(a, "example", "Prohibited")
        self.assertNotIn("example", permissions.get_permissions(b)["operations"])
        record_understanding(session.account_path(), a, "prologue", 0)
        self.assertEqual(read_progress(session.account_path(), a)[1]["prologue"], 1)
        self.assertEqual(read_progress(session.account_path(), b)[1], {})

    def test_revoked_session_while_uploading(self):
        owner, project, _ = self.pairs[0]
        token = secrets.token_urlsafe(32)
        with session.sessions() as db:
            db.execute("INSERT INTO web_sessions VALUES (?, ?, ?)",
                       (session.token_hash(token), owner, 0))

        async def receive():
            with session.sessions() as db:
                db.execute("DELETE FROM web_sessions")
            return {"type": "http.request", "body": b"x,y\n1,2\n"}

        req = Request({"type": "http", "method": "POST", "path": "/api/projects",
                       "path_params": {"project_id": project}, "query_string": b"filename=test.csv",
                       "headers": [(b"origin", b"http://localhost"),
                                   (b"content-type", b"application/octet-stream"),
                                   (b"cookie", f"{session.COOKIE}={token}".encode())]}, receive)
        with self.assertRaises(ApiError) as expired:
            session.current_user(req)
        self.assertEqual(expired.exception.status, 401)
        with session.sessions() as db:
            db.execute("UPDATE web_sessions SET expires_at=?", (int(session.time.time()) + 60,))
        self.assertEqual(session.current_user(req)["user_id"], owner)
        with self.assertRaises(ApiError) as denied:
            asyncio.run(projects.upload_dataset(req))
        self.assertEqual(denied.exception.status, 401)
        self.assertEqual(len(data.search_datasets(owner, project_id=project)), 1)

    def test_revoked_during_render(self):
        owner, project, dataset = self.pairs[0]
        folder = Path(data.get_dataset(owner, dataset)["file_path"]).parent
        token = secrets.token_urlsafe(32)
        with session.sessions() as db:
            db.execute("INSERT INTO web_sessions VALUES (?, ?, ?)",
                       (session.token_hash(token), owner, int(session.time.time()) + 60))
        req = Request({"type": "http", "path_params": {"project_id": project},
                       "headers": [(b"cookie", f"{session.COOKIE}={token}".encode())]})

        def revoke(*args, **kwargs):
            with session.sessions() as db:
                db.execute("DELETE FROM web_sessions")

        with patch("dataset_charts.plot_frame") as plot:
            plot.return_value.savefig.side_effect = revoke
            with self.assertRaises(ApiError) as denied:
                projects.save_chart(req, {"dataset_id": dataset, "x": "x", "y": "y", "kind": "Line"})
            plot.return_value.savefig.assert_called_once()
        self.assertEqual(denied.exception.status, 401)
        self.assertEqual(list(folder.glob("*.png")), [])

    @unittest.skipUnless(sys.platform == "win32", "DPAPI")
    def test_owner_restore_and_encrypted_edit(self):
        owner, project, _ = self.pairs[0]
        asset = data.upload_dataset(owner, project, "same.csv", b"x,y\n1,private-marker\n",
                                    important=True)["dataset_id"]
        path = Path(data.get_dataset(owner, asset)["file_path"])
        path.unlink()
        token = secrets.token_urlsafe(32)
        with session.sessions() as db:
            db.execute("INSERT INTO web_sessions VALUES (?, ?, ?)",
                       (session.token_hash(token), owner, int(session.time.time()) + 60))
        req = Request({"type": "http", "method": "POST",
                       "path_params": {"project_id": project, "dataset_id": asset},
                       "headers": [(b"origin", b"http://localhost"),
                                   (b"cookie", f"{session.COOKIE}={token}".encode())]})
        for _, other, _ in self.pairs[1:]:
            req.path_params["project_id"] = other
            with self.assertRaises(ApiError):
                projects.restore_working(req)
            self.assertFalse(path.exists())
        req.path_params["project_id"] = project
        with patch.object(projects, "current_user", side_effect=[{"user_id": owner},
                                                                 {"user_id": self.users[1]}]):
            with self.assertRaises(ApiError) as changed:
                projects.restore_working(req)
            self.assertEqual(changed.exception.status, 403)
            self.assertFalse(path.exists())
        self.assertEqual(projects.restore_working(req).status_code, 200)
        with patch.object(req, "url_for"):
            graph = projects.save_chart(req, {"dataset_id": asset, "x": "y", "y": "x", "kind": "Bar"})
        req.path_params["graph_id"] = json.loads(graph.body)["graph_id"]
        png = Path(projects.download_chart(req).path).read_bytes()
        self.assertTrue(png.startswith(b"\x89PNG\r\n\x1a\n"))
        restored = path.read_bytes()
        self.assertNotIn(b"private-marker", restored)
        with self.assertRaises(ApiError):
            projects.restore_working(req)
        self.assertEqual(path.read_bytes(), restored)
        changes = [{"type": "rename_columns", "mapping": {"y": "reading"}}]
        approval = permissions.request_approval(owner, "modify_original_data",
            {"dataset_id": asset, "operations": changes}, requester="engineer")
        permissions.decide_approval(approval, owner, approve=True)
        data.modify_original_dataset(owner, asset, changes, approval_id=approval)
        self.assertEqual(data.load_dataset(owner, asset)["reading"][0], "private-marker")
        self.assertNotIn(b"private-marker", path.read_bytes())
        self.assertEqual(path.with_suffix(".csv.bak").read_bytes(), restored)
        path.unlink()
        with self.assertRaises(ApiError):
            projects.restore_working(req)
        self.assertFalse(path.exists())

    def test_approved_local_edit(self):
        owner, _, dataset = self.pairs[0]
        op = "modify_original_data"
        changes = [{"type": "rename_columns", "mapping": {"y": "reading"}}]
        payload = {"dataset_id": dataset, "operations": changes}
        approval = permissions.request_approval(owner, op, payload, requester="engineer")
        permissions.decide_approval(approval, owner, approve=True)
        data.modify_original_dataset(owner, dataset, changes, approval_id=approval)
        self.assertEqual(list(data.load_dataset(owner, dataset)), ["x", "reading"])
        with self.assertRaises(PermissionError):
            data.modify_original_dataset(owner, dataset, changes, approval_id=approval)

    def test_sensitive_approval(self):
        owner, _, dataset = self.pairs[0]
        other = self.users[1]
        op = "modify_original_data"
        payload = {"dataset_id": dataset, "operations": [{"type": "drop_duplicates"}]}
        permissions.set_operation_permission(owner, op, "Automatic")
        with self.assertRaises(PermissionError):
            permissions.verify_permission(owner, op, payload)
        with self.assertRaises(PermissionError):
            permissions.request_approval(other, op, payload)
        approval = permissions.request_approval(owner, op, payload)
        with self.assertRaises(PermissionError):
            permissions.decide_approval(approval, other, approve=True)
        permissions.decide_approval(approval, owner, approve=True)

        def verify(item=payload, actor="engineer"):
            return permissions.verify_permission(owner, op, item, approval_id=approval, actor=actor)

        with self.assertRaises(PermissionError):
            verify(dict(payload, operations=[]))
        permissions.set_ai_original_modification(owner, True)
        with self.assertRaises(PermissionError):
            verify(actor="ai")
        permissions.set_operation_permission(owner, op, "Prohibited")
        with self.assertRaises(PermissionError):
            verify()
        permissions.set_operation_permission(owner, op, "Approval Required")

        def attempt(_):
            try:
                return verify()
            except PermissionError:
                return False

        with ThreadPoolExecutor(2) as pool:
            self.assertEqual(sum(pool.map(attempt, range(2))), 1)

        approval = permissions.request_approval(owner, op, payload)
        permissions.decide_approval(approval, owner, approve=True)
        with connect() as db:
            db.execute("UPDATE engineering_datasets SET content_hash=? WHERE dataset_id=?",
                       ("changed", dataset))
        with self.assertRaises(PermissionError):
            verify()
        approval = permissions.request_approval(owner, op, payload)
        permissions.decide_approval(approval, owner, approve=True)
        with connect() as db:
            db.execute("UPDATE engineering_approvals SET expires_at=? WHERE approval_id=?",
                       ("2000-01-01T00:00:00+00:00", approval))
        with self.assertRaises(PermissionError):
            verify()


if __name__ == "__main__":
    unittest.main(verbosity=2)
