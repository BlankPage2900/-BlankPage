"""Local-first storage paths for Engineering Mode.

The file backend keeps Project Storage and Global Storage at the same level.
It does not move or copy any existing dataset files. A future cloud backend
can implement the same path/asset interface without changing project records.
"""

from __future__ import annotations

import hashlib
import re
from pathlib import Path


from runtime_paths import data_root


def storage_root() -> Path:
    return data_root() / "uploads"


def _user_key(user_id: str) -> str:
    if not user_id:
        raise PermissionError("An authenticated engineer is required.")
    return hashlib.sha256(user_id.encode("utf-8")).hexdigest()[:20]


def _safe_project_part(project_id: str) -> str:
    safe = re.sub(r"[^A-Za-z0-9._-]+", "_", str(project_id).strip()).strip("._-")
    if not safe:
        raise ValueError("A valid Project ID is required.")
    return safe[:80]


def _owned_folder(user_id: str, name: str, create: bool) -> Path:
    path = storage_root() / _user_key(user_id) / name
    if path.resolve() != path:
        raise ValueError("Storage folder does not match its owner and scope.")
    if create:
        path.mkdir(parents=True, exist_ok=True)
    return path


def project_storage_path(user_id: str, project_id: str, *, create: bool = False) -> Path:
    """Return the existing per-user/per-project folder used by dataset uploads."""
    return _owned_folder(user_id, _safe_project_part(project_id), create)


def global_storage_path(user_id: str, *, create: bool = False) -> Path:
    """Return this V0 owner's Global Storage folder, separate from Project folders."""
    return _owned_folder(user_id, "_global", create)


def ensure_storage_roots(user_id: str) -> dict[str, str]:
    """Create the local Project and Global roots without touching any assets."""
    global_root = global_storage_path(user_id, create=True)
    return {"project_storage_root": str(global_root.parent), "global_storage_root": str(global_root)}
