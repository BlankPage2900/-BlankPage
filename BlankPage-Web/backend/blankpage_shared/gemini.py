"""Server-only Gemini clients. Callers must authorize operations separately."""

import logging
import os
from enum import Enum

from google import genai
from google.genai import errors, types


logger = logging.getLogger(__name__)

LANGUAGE_POLICY = (
    "Use only Chinese and English for natural language. Follow the user's language, "
    "allow mixed Chinese and English, and honor explicit switches between them. "
    "For other languages politely explain in Chinese or English that only Chinese "
    "and English are supported. Preserve code, identifiers, equations, technical "
    "terms, proper names and required structured output formats."
)


class Agent(Enum):
    MIRU = "Miru"
    FRANK = "Frank"
    KOMORI = "Komori"


_KEYS = {
    Agent.MIRU: "GEMINI_API_KEY_MAIN",
    Agent.FRANK: "GEMINI_API_KEY_MAIN",
    Agent.KOMORI: "GEMINI_API_KEY_KOMORI",
}


class GeminiConfigurationError(RuntimeError):
    """Safe to report without the SDK exception or request details."""


class GeminiRequestError(RuntimeError):
    """Non-credential failures such as quota or connectivity errors."""


def _client(agent: Agent) -> genai.Client:
    variable = _KEYS[agent]
    key = os.environ.get(variable, "")
    if not key.strip():
        raise GeminiConfigurationError(f"{agent.value} requires {variable}.")
    if not key.isascii() or not key.isprintable() or any(c.isspace() for c in key):
        raise GeminiConfigurationError(f"{agent.value} has malformed {variable}.")
    try:
        return genai.Client(
            api_key=key,
            vertexai=False,
            http_options=types.HttpOptions(
                base_url="https://generativelanguage.googleapis.com",
                headers={"User-Agent": f"BlankPage/{agent.value}"},
            ),
        )
    except Exception:
        # Never propagate SDK diagnostics, which may include request credentials.
        pass
    raise GeminiConfigurationError(f"{agent.value} could not initialize Gemini with {variable}.")


def check_configuration(agent: Agent) -> None:
    """Local readiness only. Google validates credentials on the first request."""
    client = _client(agent)
    try:
        client.close()
        return
    except Exception:
        pass
    raise GeminiConfigurationError(f"{agent.value} Gemini client cleanup failed.")


def generate_content(agent: Agent, *, model: str, contents: str,
                     character: str = "") -> types.GenerateContentResponse:
    """Use a fresh client per authorized call. Agent identity comes from backend code."""
    client = _client(agent)
    failure = GeminiRequestError(f"{agent.value} Gemini request failed.")
    try:
        with client:
            result = client.models.generate_content(
                model=model, contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=LANGUAGE_POLICY + ("\n\n" + character if character else ""),
                    **({"http_options": types.HttpOptions(timeout=30000,
                         retry_options=types.HttpRetryOptions(attempts=1))} if character else {}),
                ),
            )
    except errors.APIError as error:
        reason = str(error).lower()
        if error.code in (401, 403) or (error.code == 400 and any(
            marker in reason for marker in ("api_key", "api key", "api-key")
        )):
            failure = GeminiConfigurationError(
                f"{agent.value} Gemini access denied. Check {_KEYS[agent]} and its API restrictions."
            )
    except Exception:
        # Raise outside the handler so even chained tracebacks omit provider details.
        pass
    else:
        logger.info("Gemini agent=%s outcome=success", agent.value)
        return result
    logger.warning("Gemini agent=%s outcome=%s", agent.value, type(failure).__name__)
    raise failure
