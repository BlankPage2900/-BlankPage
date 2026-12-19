"""Backend-only transport contract. Remote IDs never serve as access grants."""

from dataclasses import dataclass
from typing import BinaryIO, Protocol

from .. import Binding


@dataclass(frozen=True, slots=True, repr=False)
class RemoteItem:
    remote_id: str
    parent_id: str
    version: str


class DriveClient(Protocol):
    def metadata(self, binding: Binding, remote_id: str) -> RemoteItem: ...

    def list_page(self, binding: Binding, parent_id: str, cursor: str | None = None
                  ) -> tuple[tuple[RemoteItem, ...], str | None]: ...

    def create_folder(self, binding: Binding, parent_id: str, name: str) -> RemoteItem: ...

    def upload(self, binding: Binding, parent_id: str, source: BinaryIO) -> RemoteItem: ...

    def download(self, binding: Binding, item: RemoteItem, target: BinaryIO) -> None: ...
