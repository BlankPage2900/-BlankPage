"""Run the browser checks against a temporary, loopback-only copy of the API."""
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
import threading
import time

import uvicorn


def run():
    tests = Path(__file__).resolve().parent
    build = Path(sys.argv[1] if len(sys.argv) > 1 else "dist").resolve(strict=True)
    sys.path.insert(0, str(tests.parents[1] / "backend"))
    with tempfile.TemporaryDirectory(prefix="blankpage-session-") as root, socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        origin = f"http://127.0.0.1:{sock.getsockname()[1]}"
        os.environ.update(BLANKPAGE_DATA_ROOT=root, BLANKPAGE_PUBLIC_ORIGIN=origin)
        os.environ["MPLCONFIGDIR"] = str(Path(root) / "matplotlib")
        from app import app
        from api.session import account_path
        from blankpage_shared.accounts import edit_accounts, register_user
        from engineering_history import create_task

        assert account_path().parent.resolve() == Path(root).resolve()
        sample = secrets.token_urlsafe(24)
        with edit_accounts(account_path()) as accounts:
            for name in ("Alpha", "Beta"):
                owner = register_user(accounts, name, sample)
                create_task(owner, "fixture", "Models", name + " task", task_id="task_" + name)

        server = uvicorn.Server(uvicorn.Config(app, access_log=False, log_level="error"))
        thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        try:
            for _ in range(100):
                if server.started:
                    break
                time.sleep(0.05)
            else:
                raise RuntimeError("Fixture API did not start")
            subprocess.run(["node", str(tests / "session-local.cjs"), str(build), origin],
                           input=sample, text=True, timeout=180, check=True)
        finally:
            server.should_exit = True
            thread.join(timeout=5)


if __name__ == "__main__":
    run()
