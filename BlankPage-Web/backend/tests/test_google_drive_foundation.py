"""Stage A only. No provider, Google SDK, credentials or application startup."""

from dataclasses import FrozenInstanceError, replace
from io import BytesIO
import os
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import create_autospec

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from google_drive import Binding, CloudHubConfig, CloudHubError, ErrorCode
from google_drive.client import DriveClient, RemoteItem
from google_drive.oauth import OAuthProvider, TokenStore
from google_drive.storage import Area, CloudHubStorage, Operation, StorageScope, require_current_scope


class FoundationTests(unittest.TestCase):
    def setUp(self):
        self.binding = Binding("synthetic-owner", "binding", "1")
        self.scope = StorageScope(self.binding, Area.TEMPORARY, Operation.GET, "project")
        self.enabled = CloudHubConfig(enabled=True)

    def test_clean_import(self):
        # Independent interpreter, no site packages, user config or bytecode writes.
        probe = """
import os, sys, threading
from unittest.mock import patch
sys.path.insert(0, sys.argv[1])
violations = []
def audit(event, args):
    if event == 'open':
        path, mode, flags = args
        if (isinstance(path, str) and path.endswith(('.py', '.pyc'))
                and not flags & (os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_TRUNC)):
            return
    elif not event.startswith(('socket.', 'sqlite3.', 'subprocess.', 'os.mkdir',
                               'os.remove', 'os.rename', 'os.putenv', 'os.unsetenv')):
        return
    violations.append(event)
    raise AssertionError(event)
sys.addaudithook(audit)
with patch.object(type(os.environ), '__getitem__', side_effect=AssertionError) as env_read, \
     patch.object(threading.Thread, 'start', side_effect=AssertionError) as start:
    import google_drive, google_drive.oauth, google_drive.client, google_drive.storage
    env_read.assert_not_called()
    start.assert_not_called()
assert not violations
assert not google_drive.CloudHubConfig.from_env().enabled
assert not {'google', 'app', 'gateway', 'memories', 'engineering_store'} & sys.modules.keys()
"""
        env = {"SystemRoot": os.environ["SystemRoot"]} if os.name == "nt" else {}
        result = subprocess.run([sys.executable, "-I", "-B", "-S", "-c", probe, str(BACKEND)],
                                env=env, capture_output=True, timeout=15)
        self.assertEqual(result.returncode, 0, result.stderr.decode(errors="replace"))
        self.assertEqual(result.stdout + result.stderr, b"")

    def test_disabled_unless_explicit_true(self):
        self.assertFalse(CloudHubConfig().enabled)
        for flag in ("", "false", "0", "yes", "1", "invalid"):
            cfg = CloudHubConfig.from_env({"BLANKPAGE_ENABLE_CLOUD_HUB": flag})
            with self.assertRaises(CloudHubError) as caught:
                require_current_scope(cfg, self.scope, self.scope, Operation.GET)
            self.assertIs(caught.exception.code, ErrorCode.DISABLED)
        self.assertEqual(CloudHubConfig.from_env({"BLANKPAGE_ENABLE_CLOUD_HUB": " True "}),
                         self.enabled)

    def test_config_reads_only_flag(self):
        class FlagOnly(dict):
            def get(self, key, default=None):
                if key != "BLANKPAGE_ENABLE_CLOUD_HUB":
                    raise AssertionError("unexpected setting")
                return super().get(key, default)

        self.assertFalse(CloudHubConfig.from_env(FlagOnly()).enabled)

    def test_immutable_and_complete(self):
        with self.assertRaises(FrozenInstanceError):
            self.scope.resource_id = "changed"
        with self.assertRaises(FrozenInstanceError):
            self.binding.revision = "2"
        for name in ("user_id", "binding_id", "revision"):
            with self.assertRaises(CloudHubError):
                replace(self.binding, **{name: " "})
        for name in ("resource_id", "operation", "area", "binding"):
            with self.assertRaises(CloudHubError):
                replace(self.scope, **{name: ""})

    def test_scope_isolation(self):
        require_current_scope(self.enabled, self.scope, self.scope, Operation.GET)
        for current in (None, replace(self.scope, area=Area.DIARY),
                        replace(self.scope, operation=Operation.PUT),
                        replace(self.scope, resource_id="other"),
                        *(replace(self.scope, binding=replace(self.binding, **{key: "other"}))
                          for key in ("user_id", "binding_id", "revision"))):
            with self.assertRaises(CloudHubError) as caught:
                require_current_scope(self.enabled, self.scope, current, Operation.GET)
            self.assertIs(caught.exception.code, ErrorCode.DENIED)
        with self.assertRaises(CloudHubError):
            require_current_scope(self.enabled, self.scope, self.scope, Operation.PUT)

    def test_errors_do_not_accept_provider_text(self):
        self.assertEqual(str(CloudHubError(ErrorCode.RECONNECT)), "cloud_hub_reconnect")
        with self.assertRaises(TypeError) as caught:
            CloudHubError("synthetic provider detail")
        self.assertNotIn("synthetic", str(caught.exception))
        self.assertNotIn("synthetic-owner", repr(self.binding))

    def test_oauth_and_vault_contracts(self):
        provider = create_autospec(OAuthProvider, instance=True, spec_set=True)
        vault = create_autospec(TokenStore, instance=True, spec_set=True)
        records = {}
        vault.save.side_effect = records.__setitem__
        vault.load.side_effect = records.get
        vault.invalidate.side_effect = lambda binding: records.pop(binding, None)
        provider.status.return_value = self.binding
        binding = provider.status(self.binding.user_id)
        vault.save(binding, b"synthetic-envelope")
        self.assertEqual(vault.load(binding), b"synthetic-envelope")
        self.assertIsNone(vault.load(replace(binding, revision="2")))
        self.assertIsNone(vault.load(replace(binding, user_id="other")))
        vault.invalidate(binding)
        self.assertIsNone(vault.load(binding))
        provider.begin.assert_not_called()
        provider.complete.assert_not_called()

    def test_storage_and_client_contracts(self):
        client = create_autospec(DriveClient, instance=True, spec_set=True)
        store = create_autospec(CloudHubStorage, instance=True, spec_set=True)
        item = RemoteItem("remote", "parent", "1")
        client.download.side_effect = lambda binding, remote, target: target.write(b"sample")

        def get(scope, asset_id, target):
            require_current_scope(self.enabled, scope, self.scope, Operation.GET)
            if asset_id != "registered":
                raise CloudHubError(ErrorCode.DENIED)
            client.download(scope.binding, item, target)

        store.get_asset.side_effect = get
        output = BytesIO()
        with self.assertRaises(CloudHubError):
            store.get_asset(self.scope, item.remote_id, output)
        with self.assertRaises(CloudHubError):
            store.get_asset(replace(self.scope, area=Area.MEMORIES), "registered", output)
        client.download.assert_not_called()
        store.get_asset(self.scope, "registered", output)
        client.download.assert_called_once_with(self.binding, item, output)
        self.assertEqual(output.getvalue(), b"sample")
        self.assertFalse(hasattr(client, "delete"))
        self.assertFalse(hasattr(client, "set_trashed"))


if __name__ == "__main__":
    unittest.main()
