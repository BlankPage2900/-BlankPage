"""Contracts only. No browser flow, token generation or vault implementation."""

from typing import Protocol

from .. import Binding


class OAuthProvider(Protocol):
    """Future implementations bind transactions to a verified backend session."""

    def begin(self, user_id: str, session_ref: str) -> str: ...

    def complete(self, user_id: str, session_ref: str, *, state: str, code: str) -> Binding: ...

    def status(self, user_id: str) -> Binding | None: ...

    def disconnect(self, binding: Binding) -> None: ...


class TokenStore(Protocol):
    """Opaque encrypted grants only. Never store plaintext or access tokens."""

    def load(self, binding: Binding) -> bytes | None: ...

    def save(self, binding: Binding, sealed_grant: bytes) -> None: ...

    def invalidate(self, binding: Binding) -> None: ...
