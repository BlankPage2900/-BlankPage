"""Optional one-turn Gemini calls for the isolated local sandbox only."""
import asyncio
import os
from pathlib import Path

from dotenv import dotenv_values
from starlette.concurrency import run_in_threadpool

from api.common import ApiError, json_body, response, string_field
from api.session import current_user
from blankpage_shared import gemini
import engineering_permissions as permissions

ROOT = Path(__file__).resolve().parents[3]
MODEL = "gemini-3.1-flash-lite"
TOOL = "gemini_text"


def instruction(role, text):
    language = ""
    if text.isascii() and any(c.isalpha() for c in text):
        language = "For English input, reply in English unless the user explicitly requests Chinese."
    elif any("\u4e00" <= c <= "\u9fff" for c in text):
        language = "For Chinese input, reply in Chinese unless the user explicitly requests English."
    return (role + "\n\nThis is a single independent turn. No previous messages are available. "
            "Never infer earlier events, user emotions or a prior conversation. If the input is "
            "unclear, ask for clarification. Match the user's language, ignoring the language "
            "of these instructions and examples. " + language)


def install(app):
    if not os.environ.get("GEMINI_API_KEY_MAIN"):
        value = dotenv_values(ROOT / ".env", interpolate=False).get("GEMINI_API_KEY_MAIN")
        if value:
            os.environ["GEMINI_API_KEY_MAIN"] = value
    roles = {}
    for agent in (gemini.Agent.FRANK, gemini.Agent.MIRU):
        skill = ROOT / ".agents" / "skills" / agent.value.lower() / "SKILL.md"
        roles[agent.value] = skill.read_text(encoding="utf-8").split("---", 2)[2].strip()
    lock = asyncio.Lock()

    async def chat(request):
        data = await json_body(request)
        owner = current_user(request)["user_id"]
        name = string_field(data, "agent", 8)
        text = string_field(data, "text", 1000).strip()
        if name not in roles or not text or data.keys() - {"agent", "text", "approval", "confirm"}:
            raise ApiError(422, "Invalid text request.")
        agent = gemini.Agent(name)
        character = instruction(roles[name], text)
        scope = {"agent": name, "text": text, "model": MODEL, "skill": character}
        if request.url.path.endswith("/prepare"):
            return response({"approval": permissions.request_approval(
                owner, TOOL, scope, requester=name, expires_in_minutes=3)})
        if data.get("confirm") is not True:
            raise ApiError(403, "Confirmation required.")
        approval = string_field(data, "approval", 128)
        if lock.locked():
            raise ApiError(429, "Busy.")
        async with lock:
            try:
                permissions.decide_approval(approval, owner, approve=True)
                permissions.verify_permission(owner, TOOL, scope, approval_id=approval)
                was_allowed = TOOL in permissions.get_permissions(owner)["authorized_external_tools"]
                if not was_allowed:
                    permissions.authorize_external_tool(owner, TOOL)
                try:
                    permissions.verify_external_tool_authorized(owner, TOOL)
                    result = await run_in_threadpool(gemini.generate_content, agent,
                        model=MODEL, contents=text, character=character)
                finally:
                    if not was_allowed:
                        permissions.authorize_external_tool(owner, TOOL, authorized=False)
            except (permissions.PermissionDenied, ValueError):
                raise ApiError(403, "Approval invalid.")
            except gemini.GeminiConfigurationError:
                raise ApiError(503, "Gemini unavailable.")
            except gemini.GeminiRequestError:
                raise ApiError(502, "Gemini request failed.")
            if current_user(request)["user_id"] != owner:
                raise ApiError(403, "Session changed.")
            reply = (result.text or "").strip()
            if not reply:
                raise ApiError(502, "Empty reply.")
            return response({"agent": name, "reply": reply})

    for action in ("prepare", "send"):
        app.router.add_route("/api/test/chat/" + action, chat, methods=["POST"])
