"""Exercise BP-02 using an isolated data root and loopback HTTP only."""
import http.client
import json
import os
from pathlib import Path
import secrets
import socket
import sys
import tempfile
import threading
import time

import uvicorn


def run():
    sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
    with tempfile.TemporaryDirectory() as directory, socket.socket() as sock:
        root = Path(directory)
        sock.bind(("127.0.0.1", 0))
        origin = f"http://127.0.0.1:{sock.getsockname()[1]}"
        os.environ.update(BLANKPAGE_DATA_ROOT=directory, BLANKPAGE_PUBLIC_ORIGIN=origin,
                          MPLCONFIGDIR=str(root / "mpl"))
        from app import app
        from api.session import account_path, sessions
        from blankpage_shared.accounts import edit_accounts, register_user

        assert account_path().parent.resolve() == root.resolve()
        sample = secrets.token_urlsafe(24)
        with edit_accounts(account_path()) as accounts:
            register_user(accounts, "Existing", sample)

        def snapshot():
            with sessions() as db:
                return account_path().read_bytes(), db.execute(
                    "SELECT * FROM web_sessions ORDER BY token_hash"
                ).fetchall()

        def request(path, payload=None, cookie=""):
            conn = http.client.HTTPConnection(*sock.getsockname(), timeout=10)
            try:
                conn.request("POST" if payload else "GET", path,
                             json.dumps(payload) if payload else None,
                             {"Origin": origin, "Content-Type": "application/json", "Cookie": cookie})
                res = conn.getresponse()
                return res.status, res.headers, json.loads(res.read())
            finally:
                conn.close()

        def check_closed(cookie=""):
            before = snapshot()
            for name in ("NewUser", "Existing"):
                status, headers, data = request("/api/accounts", {
                    "username": name, "password": sample, "confirm_password": sample,
                }, cookie)
                assert status == 403 and data["code"] == "registration_closed"
                assert "Set-Cookie" not in headers and headers["Cache-Control"] == "no-store"
                assert before == snapshot()

        server = uvicorn.Server(uvicorn.Config(app, access_log=False, log_level="error"))
        thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        try:
            for _ in range(100):
                if server.started:
                    break
                time.sleep(0.05)
            assert server.started
            check_closed()
            status, headers, _ = request("/api/session", {"username": "Existing", "password": sample})
            assert status == 200
            cookie = headers["Set-Cookie"].split(";", 1)[0]
            check_closed(cookie)
            assert request("/api/session", cookie=cookie)[0] == 200
            print("PASS API 4 refusals, account bytes and session rows unchanged, login preserved")
        finally:
            server.should_exit = True
            thread.join(5)


if __name__ == "__main__":
    run()
