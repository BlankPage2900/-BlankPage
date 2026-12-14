import os
import traceback
import unittest
from unittest.mock import patch

import httpx

import engineering_permissions
from blankpage_shared import gemini
from blankpage_shared.gemini import Agent, GeminiConfigurationError, GeminiRequestError


class GeminiTests(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.dict(os.environ, {
            "GEMINI_API_KEY_MAIN": "synthetic-main",
            "GEMINI_API_KEY_KOMORI": "synthetic-komori",
            "GOOGLE_API_KEY": "unused-google",
            "GEMINI_API_KEY": "unused-generic",
        }, clear=True))
        self.send = self.enterContext(patch.object(httpx.Client, "send", autospec=True))
        self.send.return_value = httpx.Response(200, json={"candidates": []})

    def generate(self, agent):
        return gemini.generate_content(agent, model="gemini-test", contents="private-input")

    def test_distinct_clients_and_assigned_headers(self):
        with self.assertLogs(gemini.logger, level="INFO") as logs:
            for agent in Agent:
                self.generate(agent)
        self.assertEqual(self.send.call_count, 3)
        clients = set()
        for call, agent, expected in zip(self.send.call_args_list, Agent, ("main", "main", "komori")):
            client, request = call.args
            self.assertIn(gemini.LANGUAGE_POLICY.encode(), request.content)
            clients.add(client)
            self.assertTrue(client.is_closed)
            self.assertEqual(request.url.host, "generativelanguage.googleapis.com")
            self.assertEqual(request.headers["x-goog-api-key"], "synthetic-" + expected)
            self.assertIn(agent.value, request.headers["user-agent"])
            self.assertIn(agent.value, str(logs.output))
        self.assertEqual(len(clients), 3)
        self.assertNotIn("synthetic", str(logs.output))
        self.assertNotIn("private-input", str(logs.output))

    def test_missing_and_malformed_never_fall_back(self):
        for agent in Agent:
            variable = "GEMINI_API_KEY_KOMORI" if agent is Agent.KOMORI else "GEMINI_API_KEY_MAIN"
            for bad in (None, "", " ", "bad key", "key\n"):
                with patch.dict(os.environ):
                    if bad is None:
                        del os.environ[variable]
                    else:
                        os.environ[variable] = bad
                    with self.assertRaisesRegex(GeminiConfigurationError, agent.value + ".*" + variable):
                        self.generate(agent)
        self.send.assert_not_called()

    def test_rejected_key_and_other_failures_are_sanitized(self):
        for code, message, expected in [
            (400, "API key not valid", GeminiConfigurationError),
            (403, "denied", GeminiConfigurationError),
            (400, "bad model", GeminiRequestError),
        ]:
            self.send.return_value = httpx.Response(code, json={
                "error": {"code": code, "message": message + " synthetic-komori"},
            })
            with self.assertLogs(gemini.logger, level="WARNING") as logs:
                with self.assertRaisesRegex(expected, "Komori") as caught:
                    self.generate(Agent.KOMORI)
            self.assertNotIn("synthetic", str(logs.output) + "".join(traceback.format_exception(caught.exception)))
            self.assertIsNone(caught.exception.__context__)
        self.assertEqual(self.send.call_count, 3)

    def test_engineering_authorization_requires_miru_config_before_storage(self):
        del os.environ["GEMINI_API_KEY_MAIN"]
        with patch.object(engineering_permissions, "get_permissions") as storage:
            with self.assertRaisesRegex(GeminiConfigurationError, "Miru"):
                engineering_permissions.authorize_external_tool("test", "gemini_text")
            storage.assert_not_called()
        gemini.check_configuration(Agent.KOMORI)
        self.send.assert_not_called()
