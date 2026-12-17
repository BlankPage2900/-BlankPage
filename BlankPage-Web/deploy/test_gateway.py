"""Exercise the Worker against loopback Uvicorn with disposable data and no tunnel."""
import http.client
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
import threading
import time
from types import SimpleNamespace
from unittest.mock import patch

import uvicorn

deploy = Path(__file__).resolve().parent
sys.path.insert(0, str(deploy.parent / "backend"))


def main(root):
    from gateway import create_app
    from api.session import account_path, sessions, token_hash
    from blankpage_shared.accounts import edit_accounts, register_user
    from engineering_projects import create_project
    from engineering_data import upload_dataset, get_dataset
    from engineering_store import connect

    with patch.dict(os.environ, GATEWAY_SECRET=""):
        try:
            create_app()
        except RuntimeError:
            pass
        else:
            raise AssertionError("missing secret accepted")
    for override in ({"BLANKPAGE_DATA_ROOT": ""}, {"BLANKPAGE_DATA_ROOT": str(deploy)},
                     *({"BLANKPAGE_PUBLIC_ORIGIN": value} for value in
                       ("", "http://frontend.invalid", "https://bad host", "https://frontend.invalid/"))):
        with patch.dict(os.environ, override):
            try:
                create_app()
            except RuntimeError:
                continue
            raise AssertionError("bad origin accepted")
    assert account_path().parent == Path(root).resolve()
    with edit_accounts(account_path()) as accounts:
        for name in ("Alpha", "Beta"):
            owner = register_user(accounts, name, os.environ["TEST_PASSWORD"])
            if name == "Alpha":
                with sessions() as db:
                    db.execute("INSERT INTO web_sessions VALUES (?, ?, ?)", (token_hash("expired"), owner, 1))
                project = create_project(owner, "Recovery")["project_id"]
                record = upload_dataset(owner, project, "missing.csv", b"x,y\n1,2\n", important=True)
                asset = record["dataset_id"]
                working = Path(get_dataset(owner, asset)["file_path"]).resolve()
                assert working.is_relative_to(Path(root).resolve())
                working.rename(working.with_suffix(".offline"))
                os.environ["RESTORE_PATH"] = f"projects/{project}/datasets/{asset}"
                second = upload_dataset(owner, project, "browser.csv", b"x,y\n1,3\n", important=True)
                asset = second["dataset_id"]
                working = Path(get_dataset(owner, asset)["file_path"]).resolve()
                assert working.is_relative_to(Path(root).resolve())
                working.rename(working.with_suffix(".offline"))
                os.environ["BROWSER_ASSET"] = asset

    with connect() as db:
        for state in ("published", "private"):
            db.execute("""INSERT INTO engineering_magazines
                (magazine_id,creator_user_id,title,content_json,design_json,status,revision,created_at,updated_at)
                VALUES (?, 'fixture-owner', ?, '{"body":"Sample article"}','{}',?,1,'today','today')""",
                       (state, state + " magazine", state))
        for state in ("approved", "pending"):
            db.execute("""INSERT INTO engineering_knowledge
                (entry_id,creator_user_id,category,title,content,source,visibility,status,created_at)
                VALUES (?, 'fixture-owner','Fun Facts',?,'Sample fact','Fixture','shared',?,'today')""",
                       (state, state + " fact", state))
    # Never use real provider credentials or network calls in this fixture.
    with patch.dict(os.environ, BLANKPAGE_ENABLE_CHAT="1", GEMINI_API_KEY_MAIN="fixture"), \
            patch("blankpage_shared.gemini.check_configuration"), \
            patch("blankpage_shared.gemini.generate_content", return_value=SimpleNamespace(text="fixture reply")) as provider:
        run_server()
        assert provider.call_count == (3 if len(sys.argv) > 1 else 2)
    run_server(restart=True)


def run_server(restart=False):
    from gateway import create_app
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
        server = uvicorn.Server(uvicorn.Config(create_app(), access_log=False, log_level="warning"))
        thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        try:
            for _ in range(200):
                if server.started:
                    break
                time.sleep(.05)
            assert server.started
            if restart:
                client = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
                try:
                    client.request("GET", "/api/projects", headers={
                        "X-BlankPage-Gateway": os.environ["GATEWAY_SECRET"],
                        "Cookie": (Path(os.environ["BLANKPAGE_DATA_ROOT"]) / "restart.cookie").read_text()
                    })
                    response = client.getresponse()
                    assert response.status == 200 and b'"Sample"' in response.read()
                    print("PASS restored session and project after Uvicorn restart")
                finally:
                    client.close()
                return
            subprocess.run(["node", "--experimental-strip-types", "gateway.test.mjs", str(port), *sys.argv[1:]],
                           cwd=deploy, check=True, timeout=240)
        finally:
            server.should_exit = True
            thread.join(10)
            assert not thread.is_alive()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as root, patch.dict(
        os.environ, BLANKPAGE_DATA_ROOT=root, MPLCONFIGDIR=root,
        BLANKPAGE_PUBLIC_ORIGIN="https://frontend.invalid",
        TEST_PASSWORD=secrets.token_hex(16), GATEWAY_SECRET=secrets.token_hex(32)
    ):
        main(root)
