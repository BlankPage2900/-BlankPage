"""Frank-only storage boundary. No runtime adapter is registered."""

from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True, slots=True)
class FrankScope:
    user_id: str
    binding_id: str
    binding_revision: str
    topic_id: str
    purpose: str
    consent_revision: str

    def __post_init__(self) -> None:
        for value in (self.user_id, self.binding_id, self.binding_revision,
                      self.topic_id, self.purpose, self.consent_revision):
            if not isinstance(value, str) or not value.strip():
                raise ValueError("Incomplete Frank memory scope")


def require_current_scope(requested: FrankScope, current: FrankScope | None) -> None:
    """Compare with an independently verified live grant, including for queued work."""
    if not isinstance(requested, FrankScope) or current is None or requested != current:
        raise PermissionError("Frank memory access denied")


class FrankMemoryStore(Protocol):
    """Future adapters must authorize each operation against current state."""

    def read(self, scope: FrankScope, fact_id: str) -> str | None: ...

    def correct(self, scope: FrankScope, fact_id: str, value: str) -> None: ...

    def request_removal(self, scope: FrankScope, fact_id: str) -> None: ...
