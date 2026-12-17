"""Opt-in one-turn text. No project data or chat history is added to a prompt."""
import os
from pathlib import Path
from threading import Lock

from starlette.concurrency import run_in_threadpool
from starlette.routing import Route

import engineering_permissions as permissions
from engineering_history import assert_operation_not_restricted
from api.common import ApiError, json_body, response, string_field
from api.session import current_user
from blankpage_shared import gemini

TOOL = "gemini_text"
MODEL = "gemini-3.1-flash-lite"
roles = Path(__file__).resolve().parents[3] / ".agents" / "skills"
gate = Lock()


def available():
    return (os.getenv("BLANKPAGE_ENABLE_CHAT") == "1" and bool(os.getenv("GEMINI_API_KEY_MAIN", "").strip())
            and all((roles / name / "SKILL.md").is_file() for name in ("frank", "miru")))


def status(request):
    owner = current_user(request)["user_id"]
    prefs = permissions.get_permissions(owner)
    return response({"ready": available(), "allowed": TOOL in prefs["authorized_external_tools"],
                     "blocked": prefs["operations"].get(TOOL) == "Prohibited"})


def handle(request, payload):
    owner = current_user(request)["user_id"]
    if payload.get("owner") != owner or payload.get("confirm") is not True:
        raise ApiError(403, "Account confirmation required.")
    if not gate.acquire(blocking=False):
        raise ApiError(429, "Chat is busy.")
    try:
        if request.url.path.endswith("/permission"):
            allowed = payload.get("allowed")
            if type(allowed) is not bool:
                raise ApiError(422, "Select a permission.")
            if allowed and not available():
                raise ApiError(503, "Provider is not configured.")
            permissions.authorize_external_tool(owner, TOOL, allowed)
            return status(request)
        agent = string_field(payload, "agent", 8)
        text = string_field(payload, "text", 1000).strip()
        if not text or agent not in ("Frank", "Miru") or set(payload) != {"agent", "owner", "confirm", "text"}:
            raise ApiError(422, "Only a single text message is supported.")
        if not available():
            raise ApiError(503, "Provider is not configured.")
        assert_operation_not_restricted(owner, TOOL)
        permissions.verify_external_tool_authorized(owner, TOOL)
        character = (roles / agent.lower() / "SKILL.md").read_text(encoding="utf-8").split("---", 2)[-1]
        character += "\nSingle independent turn. No history, tools or access to user files."
        scope = dict(agent=agent, text=text, model=MODEL, skill=character)
        approval = permissions.request_approval(owner, TOOL, scope, requester=agent, expires_in_minutes=3)
        permissions.decide_approval(approval, owner, approve=True)
        permissions.verify_permission(owner, TOOL, scope, approval_id=approval)
        if current_user(request)["user_id"] != owner:
            raise ApiError(403, "Session changed.")
        result = gemini.generate_content(gemini.Agent(agent), model=MODEL, contents=text, character=character)
        if current_user(request)["user_id"] != owner:
            raise ApiError(403, "Session changed.")
        reply = (result.text or "").strip()
        if not reply:
            raise ApiError(502, "No response.")
        return response({"agent": agent, "reply": reply})
    except PermissionError as exc:
        raise ApiError(403, "External tool access denied.") from exc
    except (OSError, gemini.GeminiConfigurationError) as exc:
        raise ApiError(503, "Provider unavailable.") from exc
    except (ValueError, gemini.GeminiRequestError) as exc:
        raise ApiError(502, "Provider request failed.") from exc
    finally:
        gate.release()


async def post(request):
    return await run_in_threadpool(handle, request, await json_body(request))


routes = [Route("/api/chat/permission", status), Route("/api/chat/permission", post, methods=["POST"]),
          Route("/api/chat", post, methods=["POST"])]
