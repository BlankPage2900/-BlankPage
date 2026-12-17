import hashlib
import secrets
import sqlite3
import time
from contextlib import closing, contextmanager
from pathlib import Path

from starlette.concurrency import run_in_threadpool
from starlette.requests import Request
from starlette.routing import Route

from api.common import ApiError, json_body, public_origin, require_origin, response, string_field
from blankpage_shared.accounts import load_memory, login_user
from runtime_paths import data_root

COOKIE = "blankpage_session"
SESSION_SECONDS = 8 * 60 * 60


def account_path() -> Path:
    return data_root() / "accounts.json"


@contextmanager
def sessions():
    root = data_root()
    root.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(root / "sessions.sqlite3")) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS web_sessions (
            token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL
        )""")
        yield db


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def current_user(request: Request) -> dict:
    token = request.cookies.get(COOKIE)
    if not token or len(token) > 128:
        raise ApiError(401, "Sign in to continue.")
    with sessions() as db:
        record = db.execute(
            "SELECT user_id FROM web_sessions WHERE token_hash=? AND expires_at>?",
            (token_hash(token), int(time.time())),
        ).fetchone()
    user = load_memory(account_path())["users"].get(record[0]) if record else None
    if not user or user.get("user_id") != record[0]:
        raise ApiError(401, "Sign in to continue.")
    return {"user_id": user["user_id"], "username": user["username"]}


def issue_session(request: Request, user_id: str, username: str, status: int):
    token = secrets.token_urlsafe(32)
    previous = request.cookies.get(COOKIE)
    now = int(time.time())
    with sessions() as db:
        db.execute("DELETE FROM web_sessions WHERE expires_at<=?", (now,))
        if previous and len(previous) <= 128:
            db.execute("DELETE FROM web_sessions WHERE token_hash=?", (token_hash(previous),))
        db.execute("INSERT INTO web_sessions VALUES (?, ?, ?)", (token_hash(token), user_id, now + SESSION_SECONDS))
    result = response({"user_id": user_id, "username": username}, status)
    result.set_cookie(
        COOKIE, token, max_age=SESSION_SECONDS, httponly=True,
        secure=public_origin(request).startswith("https://"), samesite="lax", path="/api",
    )
    return result


def authenticate(request: Request, username: str, password: str):
    accounts = load_memory(account_path())
    user_id = login_user(accounts, username, password)
    if not user_id:
        raise ApiError(401, "Invalid username or password.")
    return issue_session(request, user_id, accounts["users"][user_id]["username"], 200)


def credentials(payload: dict) -> tuple[str, str]:
    username = string_field(payload, "username", 100).strip()
    password = string_field(payload, "password", 256)
    if not username or not password:
        raise ApiError(422, "Username and password are required.")
    return username, password


async def create_account(request: Request):
    # BP-02: no public creation path until versioned consent is implemented.
    require_origin(request)
    return response({
        "code": "registration_closed",
        "error": "Registration is unavailable.",
        "error_zh": "注册暂未开放。",
    }, status=403)


async def start_session(request: Request):
    username, password = credentials(await json_body(request))
    return await run_in_threadpool(authenticate, request, username, password)


def read_session(request: Request):
    return response(current_user(request))


def chat_session(request: Request):
    from engineering_permissions import get_permissions
    owner = current_user(request)["user_id"]
    settings = get_permissions(owner)
    # The pilot cannot consume engineering approvals. Fail closed for those accounts.
    if ("gemini_text" not in settings["authorized_external_tools"]
            or settings["operations"].get("gemini_text") != "Automatic"):
        raise ApiError(403, "External tool access denied.")
    return response({"user_id": owner, "chat": True})


def end_session(request: Request):
    require_origin(request)
    token = request.cookies.get(COOKIE)
    if token and len(token) <= 128:
        with sessions() as db:
            db.execute("DELETE FROM web_sessions WHERE token_hash=?", (token_hash(token),))
    result = response({"signed_out": True})
    result.delete_cookie(
        COOKIE, path="/api", httponly=True, secure=public_origin(request).startswith("https://"), samesite="lax",
    )
    return result


routes = [
    Route("/api/accounts", create_account, methods=["POST"]),
    Route("/api/session", start_session, methods=["POST"]),
    Route("/api/session", read_session),
    Route("/api/session/chat", chat_session),
    Route("/api/session", end_session, methods=["DELETE"]),
]
