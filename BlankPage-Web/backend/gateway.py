"""Protected Uvicorn entry point for the tunnel. Local Vite still uses app:app."""
import os
import re
from pathlib import Path
from secrets import compare_digest
from urllib.parse import urlsplit

from starlette.datastructures import Headers
from starlette.responses import JSONResponse

from app import app


def create_app():
    secret = os.environ.get("GATEWAY_SECRET", "")
    public = os.environ.get("BLANKPAGE_PUBLIC_ORIGIN", "")
    origin = urlsplit(public)
    if not re.fullmatch("[a-f0-9]{64}", secret):
        raise RuntimeError("A 32-byte lowercase hex GATEWAY_SECRET is required")
    root = Path(os.environ.get("BLANKPAGE_DATA_ROOT", ""))
    if (not root.is_absolute() or not root.is_dir() or
            root.resolve().is_relative_to(Path(__file__).resolve().parents[2])):
        raise RuntimeError("BLANKPAGE_DATA_ROOT must be an existing absolute directory outside the repository")
    if (not origin.hostname or public != f"https://{origin.hostname}"
            or not re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"
                                r"(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+", origin.hostname)):
        raise RuntimeError("Set BLANKPAGE_PUBLIC_ORIGIN to the exact HTTPS frontend origin")

    async def protected(scope, receive, send):
        if scope["type"] == "websocket":
            await send({"type": "websocket.close", "code": 1008})
            return
        if scope["type"] == "http":
            values = Headers(scope=scope).getlist("x-blankpage-gateway")
            if len(values) != 1 or not compare_digest(values[0].encode(), secret.encode()):
                denied = JSONResponse({"error": "Forbidden"}, status_code=403,
                                      headers={"Cache-Control": "private, no-store"})
                return await denied(scope, receive, send)
            # The application has no reason to receive service credentials.
            scope = dict(scope, headers=[(k, v) for k, v in scope["headers"]
                                         if k.lower() in {b"host", b"content-type", b"content-length",
                                                          b"cookie", b"origin", b"x-blankpage-language"}])
        await app(scope, receive, send)

    return protected
