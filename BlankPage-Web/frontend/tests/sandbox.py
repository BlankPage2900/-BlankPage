"""Run with python -I -B tests/sandbox.py <vite sandbox output>."""
import base64
import os
from pathlib import Path
import sys
import tempfile
import uvicorn
from starlette.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware


def run():
    live = "--gemini" in sys.argv[2:]
    port = 64438 if live else 64437
    build = Path(sys.argv[1]).resolve(strict=True)
    sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
    with tempfile.TemporaryDirectory(prefix="bp-test-") as root:
        os.environ.update(BLANKPAGE_DATA_ROOT=root, BLANKPAGE_PUBLIC_ORIGIN=f"http://127.0.0.1:{port}",
                          MPLCONFIGDIR=str(Path(root) / "matplotlib"))
        from app import app
        from api.session import credentials, current_user, account_path
        from api.common import ApiError, response, json_body, string_field
        from blankpage_shared.accounts import edit_accounts, register_user
        if account_path().parent.resolve() != Path(root).resolve():
            raise RuntimeError("Expected isolated account storage")

        async def register(request):
            data = await json_body(request)
            if data.get("agreed") is not True:
                raise ApiError(403, "Test consent required")
            with edit_accounts(account_path()) as accounts:
                if not register_user(accounts, *credentials(data)):
                    raise ApiError(409, "Name taken")
            return response({"created": True})

        async def message(request):
            data = await json_body(request)
            current_user(request)
            agent = data.get("agent")
            text = string_field(data, "text", 1000).strip()
            try:
                blob = base64.b64decode(string_field(data, "content", 5464), validate=True)
            except ValueError:
                raise ApiError(422, "Invalid file")
            if agent not in ("Frank", "Miru") or len(blob) > 4096 or not (text or blob):
                raise ApiError(422, "Invalid message")
            return response({"agent": agent, "length": len(text), "bytes": len(blob)})

        app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1"])
        app.router.add_route("/api/test/register", register, methods=["POST"])
        app.router.add_route("/api/test/message", message, methods=["POST"])
        if live:
            sys.path.insert(0, str(Path(__file__).resolve().parent))
            from sandbox_chat import install
            install(app)
        app.mount("/", StaticFiles(directory=build, html=True))
        uvicorn.run(app, host="127.0.0.1", port=port, access_log=False)


if __name__ == "__main__":
    run()
