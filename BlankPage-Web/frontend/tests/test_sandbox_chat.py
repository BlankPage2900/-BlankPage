"""Offline tests with backend on PYTHONPATH. No Gemini calls."""
import os
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from starlette.applications import Starlette
from starlette.testclient import TestClient
from api.common import ApiError, error_response
import sandbox_chat as chat


class ChatTests(unittest.TestCase):
    def test_one_turn(self):
        root = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, BLANKPAGE_DATA_ROOT=root,
            BLANKPAGE_PUBLIC_ORIGIN="http://testserver", GEMINI_API_KEY_MAIN="synthetic"))
        self.enterContext(patch.object(chat, "current_user", return_value={"user_id": "test-owner"}))
        self.enterContext(patch.object(chat.gemini, "check_configuration"))
        generate = self.enterContext(patch.object(chat.gemini, "generate_content",
            return_value=SimpleNamespace(text="mock")))
        app = Starlette(exception_handlers={ApiError: error_response})
        chat.install(app)
        client = self.enterContext(TestClient(app))
        client.headers["origin"] = "http://testserver"

        def post(action, **data):
            return client.post("/api/test/chat/" + action, json=data)

        for name, text, language in [
            ("Frank", "Explain band gap.", "reply in English"),
            ("Miru", "请帮我安排海报创作。", "reply in Chinese"),
        ]:
            payload = dict(agent=name, text=text)
            token = post("prepare", **payload).json()["approval"]
            payload.update(approval=token, confirm=True)
            self.assertEqual(post("send", **payload).status_code, 200)
            args = generate.call_args
            self.assertEqual(args.args[0].value, name)
            self.assertEqual(args.kwargs["contents"], text)
            self.assertIn(language, args.kwargs["character"])
            self.assertIn("No previous messages", args.kwargs["character"])
            self.assertIn("# " + name, args.kwargs["character"])
            self.assertEqual(post("send", **payload).status_code, 403)
            self.assertNotIn(chat.TOOL, chat.permissions.get_permissions("test-owner")["authorized_external_tools"])
        self.assertEqual(post("prepare", agent="Komori", text="x").status_code, 422)
        token = post("prepare", agent="Frank", text="x").json()["approval"]
        self.assertEqual(post("send", agent="Miru", text="x", approval=token, confirm=True).status_code, 403)
        self.assertEqual(generate.call_count, 2)

