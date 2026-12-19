"""Application-facing storage contracts. No provider, scheduler or disposal."""

from dataclasses import dataclass
from enum import Enum
from typing import BinaryIO, Protocol

from .. import Binding, CloudHubConfig, CloudHubError, ErrorCode


class Area(str, Enum):
    MEMORIES = "memories"
    DIARY = "diary"
    ORIGINALS = "original-materials"
    IMPORTANT = "important-uploads"
    TEMPORARY = "temporary"


class Operation(str, Enum):
    LAYOUT = "layout"
    LIST = "list"
    PUT = "put"
    GET = "get"
    REQUEST_REMOVAL = "request_removal"


@dataclass(frozen=True, slots=True, repr=False)
class StorageScope:
    binding: Binding
    area: Area
    operation: Operation
    resource_id: str  # Backend-resolved project, topic or user collection.

    def __post_init__(self) -> None:
        if (not isinstance(self.binding, Binding) or not isinstance(self.area, Area)
                or not isinstance(self.operation, Operation)
                or not isinstance(self.resource_id, str) or not self.resource_id.strip()):
            raise CloudHubError(ErrorCode.DENIED)


def require_current_scope(config: CloudHubConfig, requested: StorageScope,
                          current: StorageScope | None, operation: Operation) -> None:
    """Precondition only. The caller must independently authorize the object."""
    config.require_enabled()
    if (not isinstance(requested, StorageScope) or not isinstance(current, StorageScope)
            or requested.operation is not operation or requested != current):
        raise CloudHubError(ErrorCode.DENIED)


class CloudHubStorage(Protocol):
    """Use application IDs only. A removal request records intent, never disposal."""

    def ensure_layout(self, scope: StorageScope) -> None: ...

    def list_assets(self, scope: StorageScope) -> tuple[str, ...]: ...

    def put_asset(self, scope: StorageScope, asset_id: str, source: BinaryIO) -> None: ...

    def get_asset(self, scope: StorageScope, asset_id: str, target: BinaryIO) -> None: ...

    def request_removal(self, scope: StorageScope, asset_id: str) -> None: ...
