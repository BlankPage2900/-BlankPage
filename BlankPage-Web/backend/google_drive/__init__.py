"""Inert Cloud Hub contracts. No provider is registered at import time."""

from dataclasses import dataclass
from enum import Enum
from typing import Mapping


class ErrorCode(str, Enum):
    DISABLED = "cloud_hub_disabled"
    DENIED = "cloud_hub_denied"
    RECONNECT = "cloud_hub_reconnect"
    UNAVAILABLE = "cloud_hub_unavailable"


class CloudHubError(Exception):
    """Only fixed, non-sensitive codes cross the provider boundary."""

    def __init__(self, code: ErrorCode):
        if not isinstance(code, ErrorCode):
            raise TypeError("Expected a Cloud Hub error code")
        self.code = code
        super().__init__(code.value)


@dataclass(frozen=True, slots=True)
class CloudHubConfig:
    enabled: bool = False

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> "CloudHubConfig":
        if env is None:
            from os import environ
            env = environ
        flag = env.get("BLANKPAGE_ENABLE_CLOUD_HUB", "")
        return cls(enabled=isinstance(flag, str) and flag.strip().lower() == "true")

    def require_enabled(self) -> None:
        if self.enabled is not True:
            raise CloudHubError(ErrorCode.DISABLED)


@dataclass(frozen=True, slots=True, repr=False)
class Binding:
    """Backend-issued identifiers, never tokens or client-provided authority."""

    user_id: str
    binding_id: str
    revision: str

    def __post_init__(self) -> None:
        if not all(isinstance(v, str) and v.strip()
                   for v in (self.user_id, self.binding_id, self.revision)):
            raise CloudHubError(ErrorCode.DENIED)
