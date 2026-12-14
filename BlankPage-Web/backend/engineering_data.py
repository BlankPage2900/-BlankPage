"""Per-engineer dataset upload, inspection, search and safe preprocessing."""

from __future__ import annotations

import hashlib
from io import BytesIO
import importlib.util
import json
import re
import secrets
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from engineering_store import connect
from engineering_archive import ArchiveUnavailable, encrypted_working, preserve, read_pair, working_bytes
from engineering_permissions import verify_permission
from engineering_storage import project_storage_path, storage_root


MAX_UPLOAD_BYTES = 50 * 1024 * 1024
SUPPORTED_FORMATS = {".csv", ".tsv", ".json", ".xlsx"}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _safe_part(value: str, label: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", str(value).strip()).strip("._-")
    if not cleaned:
        raise ValueError(f"A valid {label} is required.")
    return cleaned[:80]


def _root() -> Path:
    root = storage_root()
    root.mkdir(parents=True, exist_ok=True)
    return root


def get_user_artifact_dir(user_id: str) -> Path:
    """Return an owner-isolated folder for generated images and exports."""
    if not user_id:
        raise ValueError("An authenticated engineer user_id is required.")
    user_key = hashlib.sha256(user_id.encode("utf-8")).hexdigest()[:20]
    folder = (_root() / user_key / "artifacts").resolve()
    if _root() not in folder.parents:
        raise ValueError("Invalid artifact path.")
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def _read_frame(filename: str, content: bytes) -> pd.DataFrame:
    suffix = Path(filename).suffix.casefold()
    if suffix not in SUPPORTED_FORMATS:
        raise ValueError(f"Unsupported file format {suffix!r}; use CSV, TSV, JSON, or XLSX.")
    if suffix == ".xlsx" and importlib.util.find_spec("openpyxl") is None:
        raise RuntimeError("XLSX support requires the already-installed openpyxl package.")

    source = BytesIO(content)
    try:
        if suffix == ".csv":
            frame = pd.read_csv(source)
        elif suffix == ".tsv":
            frame = pd.read_csv(source, sep="\t")
        elif suffix == ".json":
            frame = pd.read_json(source)
        else:
            frame = pd.read_excel(source, engine="openpyxl")
    except Exception as error:
        raise ValueError(f"Could not read dataset: {error}") from error
    if frame.empty or len(frame.columns) == 0:
        raise ValueError("The dataset must contain at least one row and one column.")
    if len(frame.columns) > 2000:
        raise ValueError("The dataset exceeds the 2,000-column safety limit.")
    if frame.columns.duplicated().any():
        raise ValueError("Column names must be unique.")
    if any(not str(column).strip() for column in frame.columns):
        raise ValueError("Column names cannot be blank.")
    return frame


def inspect_frame(frame: pd.DataFrame) -> dict:
    def unique_count(series: pd.Series) -> int:
        try:
            return int(series.nunique(dropna=True))
        except TypeError:
            return int(series.map(repr).nunique(dropna=True))

    return {
        "rows": int(frame.shape[0]),
        "columns_count": int(frame.shape[1]),
        "columns": [
            {
                "name": str(column),
                "dtype": str(frame[column].dtype),
                "missing": int(frame[column].isna().sum()),
                "unique": unique_count(frame[column]),
            }
            for column in frame.columns
        ],
    }


def _store_frame(
    user_id: str,
    project_id: str,
    name: str,
    frame: pd.DataFrame,
    *,
    suffix: str,
    source_dataset_id: str | None = None,
    history_action: str = "upload",
    original: bytes | None = None,
    history_details: dict | None = None,
) -> dict:
    dataset_id = "dataset_" + secrets.token_hex(12)
    safe_name = _safe_part(Path(name).stem or "dataset", "dataset name")
    suffix = suffix.casefold()
    folder = project_storage_path(user_id, project_id, create=True)
    marker = "!sealed!" if original is not None else ""
    destination = folder / f"{dataset_id}_{marker}{safe_name}{suffix}"
    temporary = destination.with_name(destination.stem + ".tmp" + destination.suffix)
    raw = _frame_bytes(frame, suffix)
    content_hash = hashlib.sha256(raw).hexdigest()
    metadata = inspect_frame(frame)
    metadata.update({"sha256": content_hash, "derived_from": source_dataset_id})
    created_at = _now()
    try:
        scope = (user_id, project_id, dataset_id)
        temporary.write_bytes(working_bytes(raw, scope, content_hash) if marker else raw)
        if marker and working_bytes(temporary.read_bytes(), scope, content_hash, decrypt=True) != raw:
            raise ArchiveUnavailable("Working copy not verified")
        temporary.replace(destination)
        with connect() as db:
            db.execute(
                """INSERT INTO engineering_datasets
                   (dataset_id, owner_user_id, project_id, name, file_path, file_format,
                    content_hash, row_count, column_count, metadata_json, source_dataset_id, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    dataset_id, user_id, project_id, safe_name, str(destination), suffix[1:],
                    content_hash, metadata["rows"], metadata["columns_count"],
                    json.dumps(metadata, sort_keys=True), source_dataset_id, created_at,
                ),
            )
            if original is not None:
                preserve(db, user_id, project_id, dataset_id, original, raw, created_at)
            db.execute(
                """INSERT INTO engineering_dataset_history
                   (history_id, owner_user_id, dataset_id, action, details_json, created_at)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (
                    "history_" + secrets.token_hex(12), user_id, dataset_id, history_action,
                    json.dumps(history_details or {}, sort_keys=True), created_at,
                ),
            )
    except Exception:
        destination.unlink(missing_ok=True)
        temporary.unlink(missing_ok=True)
        raise
    return {
        "dataset_id": dataset_id,
        "owner_user_id": user_id,
        "project_id": project_id,
        "name": safe_name,
        "format": suffix[1:],
        "created_at": created_at,
        **metadata,
    }


def upload_dataset(user_id: str, project_id: str, filename: str, content: bytes, *, important=False) -> dict:
    if not isinstance(content, (bytes, bytearray)) or not content:
        raise ValueError("Dataset content must be non-empty bytes.")
    if len(content) > MAX_UPLOAD_BYTES:
        raise ValueError("Dataset exceeds the 50 MiB upload limit.")
    safe_name = Path(filename or "").name
    frame = _read_frame(safe_name, bytes(content))
    result = _store_frame(
        user_id, project_id, safe_name, frame, suffix=Path(safe_name).suffix,
        original=bytes(content) if important else None,
        history_action="important-upload" if important else "upload",
    )
    from engineering_contributor import record_accepted_contribution

    record_accepted_contribution(user_id, "dataset", result["dataset_id"])
    return result


def get_dataset(user_id: str, dataset_id: str) -> dict:
    if not user_id:
        raise PermissionError("An authenticated engineer user_id is required.")
    with connect() as db:
        row = db.execute(
            "SELECT * FROM engineering_datasets WHERE dataset_id=? AND owner_user_id=?",
            (dataset_id, user_id),
        ).fetchone()
    if row is None:
        raise KeyError("Dataset was not found for this engineer.")
    return dict(row) | {"metadata": json.loads(row["metadata_json"])}


def restore_working(user_id, project_id, dataset_id, *, recheck):
    """Caller supplies the authenticated owner. Never replace an existing or edited version."""
    scope = (user_id, project_id, dataset_id)
    with connect() as db:
        db.execute("BEGIN IMMEDIATE")
        _, processed = read_pair(db, *scope)
        row = db.execute("SELECT file_path,content_hash FROM engineering_datasets WHERE dataset_id=?",
                         (dataset_id,)).fetchone()
        path, digest = Path(row[0]), row[1]
        if (path.parent != project_storage_path(user_id, project_id) or path.resolve() != path
                or not encrypted_working(path, dataset_id)
                or hashlib.sha256(processed).hexdigest() != digest):
            raise ArchiveUnavailable("Working version unavailable")
        sealed = working_bytes(processed, scope, digest)
        if working_bytes(sealed, scope, digest, decrypt=True) != processed:
            raise ArchiveUnavailable("Working copy not verified")
        if recheck() != user_id:
            raise PermissionError("Session changed")
        with path.open("xb") as stream:
            try:
                stream.write(sealed)
                stream.flush()
            except OSError:
                stream.close()
                path.unlink(missing_ok=True)
                raise


def load_dataset(user_id: str, dataset_id: str, *, expected_hash: str | None = None) -> pd.DataFrame:
    record = get_dataset(user_id, dataset_id)
    folder = project_storage_path(user_id, record["project_id"])
    path = Path(record["file_path"])
    if path.parent != folder or path.resolve() != path:
        raise ValueError("Dataset file does not match its project.")
    if not path.is_file():
        raise FileNotFoundError("The stored dataset file is missing.")
    raw = path.read_bytes()
    if encrypted_working(path, dataset_id):
        raw = working_bytes(raw, (user_id, record["project_id"], dataset_id),
                            record["content_hash"], decrypt=True)
    actual_hash = hashlib.sha256(raw).hexdigest()
    if actual_hash != record["content_hash"]:
        raise ValueError("Dataset integrity check failed; the stored file changed outside the app.")
    if expected_hash is not None and actual_hash != expected_hash:
        raise ValueError("The selected dataset changed after approval.")
    return _read_frame(path.name, raw)


def inspect_dataset(user_id: str, dataset_id: str, *, expected_hash: str | None = None) -> dict:
    frame = load_dataset(user_id, dataset_id, expected_hash=expected_hash)
    record = get_dataset(user_id, dataset_id)
    return {"dataset_id": dataset_id, "name": record["name"], **inspect_frame(frame)}


def search_datasets(
    user_id: str,
    query: str = "",
    *,
    project_id: str | None = None,
) -> list[dict]:
    if not user_id:
        raise PermissionError("An authenticated engineer user_id is required.")
    sql = "SELECT * FROM engineering_datasets WHERE owner_user_id=?"
    args: list[object] = [user_id]
    if project_id:
        sql += " AND project_id=?"
        args.append(project_id)
    if query.strip():
        sql += " AND (name LIKE ? OR project_id LIKE ?)"
        args.extend([f"%{query.strip()}%", f"%{query.strip()}%"])
    sql += " ORDER BY created_at DESC"
    with connect() as db:
        rows = db.execute(sql, args).fetchall()
    return [dict(row) | {"metadata": json.loads(row["metadata_json"])} for row in rows]


def get_dataset_history(user_id: str, dataset_id: str) -> list[dict]:
    get_dataset(user_id, dataset_id)
    with connect() as db:
        rows = db.execute(
            """SELECT * FROM engineering_dataset_history
               WHERE owner_user_id=? AND dataset_id=? ORDER BY created_at""",
            (user_id, dataset_id),
        ).fetchall()
    return [dict(row) | {"details": json.loads(row["details_json"])} for row in rows]


def preprocess_dataset(
    user_id: str,
    dataset_id: str,
    operations: list[dict],
    *,
    approval_id: str | None = None,
) -> dict:
    """Create a processed copy; the source file is never overwritten."""
    payload = {"dataset_id": dataset_id, "operations": operations}
    source = get_dataset(user_id, dataset_id)
    verify_permission(user_id, "preprocess_dataset", payload, approval_id=approval_id)
    frame = load_dataset(user_id, dataset_id, expected_hash=source["content_hash"]).copy()
    for operation in operations:
        kind = operation.get("type")
        if kind == "drop_duplicates":
            frame = frame.drop_duplicates().reset_index(drop=True)
        elif kind == "drop_missing":
            subset = operation.get("columns")
            if subset:
                _require_columns(frame, subset)
            frame = frame.dropna(subset=subset).reset_index(drop=True)
        elif kind == "fill_missing":
            strategy = operation.get("strategy", "median")
            columns = operation.get("columns", list(frame.columns))
            _require_columns(frame, columns)
            if strategy == "median":
                selected = [c for c in columns if pd.api.types.is_numeric_dtype(frame[c])]
                for column in selected:
                    if frame[column].isna().any():
                        frame[column] = frame[column].fillna(frame[column].median())
            elif strategy == "mean":
                selected = [c for c in columns if pd.api.types.is_numeric_dtype(frame[c])]
                for column in selected:
                    if frame[column].isna().any():
                        frame[column] = frame[column].fillna(frame[column].mean())
            elif strategy == "most_frequent":
                for column in columns:
                    modes = frame[column].mode(dropna=True)
                    if not modes.empty:
                        frame[column] = frame[column].fillna(modes.iloc[0])
            elif strategy == "constant":
                value = operation.get("value")
                frame[columns] = frame[columns].fillna(value)
            else:
                raise ValueError("Fill strategy must be median, mean, most_frequent, or constant.")
        elif kind == "select_columns":
            columns = operation.get("columns", [])
            if not columns:
                raise ValueError("select_columns requires at least one column.")
            _require_columns(frame, columns)
            frame = frame.loc[:, columns].copy()
        elif kind == "rename_columns":
            mapping = operation.get("mapping", {})
            _require_columns(frame, list(mapping))
            renamed = [mapping.get(column, column) for column in frame.columns]
            if len(set(renamed)) != len(renamed) or any(not str(c).strip() for c in renamed):
                raise ValueError("Renamed columns must remain unique and non-empty.")
            frame = frame.rename(columns=mapping)
        else:
            raise ValueError(f"Unsupported preprocessing operation: {kind!r}.")
    result = _store_frame(
        user_id,
        source["project_id"],
        source["name"] + "_processed",
        frame,
        suffix=".csv",
        source_dataset_id=dataset_id,
        history_action="preprocess_copy",
        history_details={"operations": operations},
    )
    return result


def modify_original_dataset(
    user_id: str,
    dataset_id: str,
    operations: list[dict],
    *,
    actor: str = "engineer",
    approval_id: str | None = None,
) -> dict:
    """Modify an original file only when owner permissions allow it."""
    if actor not in {"engineer", "ai"}:
        raise ValueError("actor must be 'engineer' or 'ai'.")
    payload = {"dataset_id": dataset_id, "operations": operations}
    record = get_dataset(user_id, dataset_id)
    verify_permission(
        user_id,
        "modify_original_data",
        payload,
        approval_id=approval_id,
        actor=actor,
        modifies_original_data=True,
    )
    frame = load_dataset(user_id, dataset_id, expected_hash=record["content_hash"]).copy()
    transformed = _apply_operations(frame, operations)
    path = Path(record["file_path"])
    rollback_path = path.with_name(path.stem + ".rollback" + path.suffix)
    try:
        lock = rollback_path.open("xb")
    except FileExistsError as error:
        raise FileExistsError("Another modification is active or needs recovery before editing this dataset.") from error
    backup_path = path.with_suffix(path.suffix + ".bak")
    temporary = path.with_name(path.stem + ".tmp" + path.suffix)
    replaced = False
    try:
        with lock:
            original = path.read_bytes()
            sealed = encrypted_working(path, dataset_id)
            scope = (user_id, record["project_id"], dataset_id)
            if sealed:
                working_bytes(original, scope, record["content_hash"], decrypt=True)
            elif hashlib.sha256(original).hexdigest() != record["content_hash"]:
                raise ValueError("The dataset changed before the edit acquired its write claim.")
            lock.write(original)
        if not backup_path.exists():
            backup_path.write_bytes(original)
        raw = _frame_bytes(transformed, path.suffix)
        content_hash = hashlib.sha256(raw).hexdigest()
        temporary.write_bytes(working_bytes(raw, scope, content_hash) if sealed else raw)
        if sealed and working_bytes(temporary.read_bytes(), scope, content_hash, decrypt=True) != raw:
            raise ArchiveUnavailable("Working copy not verified")
        temporary.replace(path)
        replaced = True
        metadata = inspect_frame(transformed) | {"sha256": content_hash}
        with connect() as db:
            db.execute(
                """UPDATE engineering_datasets
                   SET content_hash=?, row_count=?, column_count=?, metadata_json=?
                   WHERE dataset_id=? AND owner_user_id=?""",
                (content_hash, metadata["rows"], metadata["columns_count"], json.dumps(metadata), dataset_id, user_id),
            )
            db.execute(
                """INSERT INTO engineering_dataset_history
                   (history_id, owner_user_id, dataset_id, action, details_json, created_at)
                   VALUES (?, ?, ?, 'modify_original', ?, ?)""",
                ("history_" + secrets.token_hex(12), user_id, dataset_id,
                 json.dumps({"operations": operations, "actor": actor, "backup": str(backup_path)}), _now()),
            )
    except Exception:
        if replaced:
            rollback_path.replace(path)
        else:
            rollback_path.unlink(missing_ok=True)
        temporary.unlink(missing_ok=True)
        raise
    else:
        rollback_path.unlink(missing_ok=True)
    return {"dataset_id": dataset_id, "metadata": metadata, "backup_path": str(backup_path)}


def _require_columns(frame: pd.DataFrame, columns: list[str]) -> None:
    missing = [column for column in columns if column not in frame.columns]
    if missing:
        raise ValueError(f"Unknown columns: {missing}")


def _frame_bytes(frame: pd.DataFrame, suffix: str) -> bytes:
    output = BytesIO()
    if suffix == ".csv":
        frame.to_csv(output, index=False)
    elif suffix == ".tsv":
        frame.to_csv(output, sep="\t", index=False)
    elif suffix == ".json":
        frame.to_json(output, orient="records", indent=2)
    elif suffix == ".xlsx":
        if importlib.util.find_spec("openpyxl") is None:
            raise RuntimeError("XLSX support requires the already-installed openpyxl package.")
        frame.to_excel(output, index=False, engine="openpyxl")
    else:
        raise ValueError("Unsupported output format.")
    return output.getvalue()


def _apply_operations(frame: pd.DataFrame, operations: list[dict]) -> pd.DataFrame:
    """Shared operation handler used for copy and explicit original edits."""
    for operation in operations:
        kind = operation.get("type")
        if kind == "drop_duplicates":
            frame = frame.drop_duplicates().reset_index(drop=True)
        elif kind == "drop_missing":
            subset = operation.get("columns")
            if subset:
                _require_columns(frame, subset)
            frame = frame.dropna(subset=subset).reset_index(drop=True)
        elif kind == "fill_missing":
            strategy = operation.get("strategy", "median")
            columns = operation.get("columns", list(frame.columns))
            _require_columns(frame, columns)
            if strategy == "median":
                for c in columns:
                    if pd.api.types.is_numeric_dtype(frame[c]):
                        frame[c] = frame[c].fillna(frame[c].median())
            elif strategy == "mean":
                for c in columns:
                    if pd.api.types.is_numeric_dtype(frame[c]):
                        frame[c] = frame[c].fillna(frame[c].mean())
            elif strategy == "most_frequent":
                for c in columns:
                    modes = frame[c].mode(dropna=True)
                    if not modes.empty:
                        frame[c] = frame[c].fillna(modes.iloc[0])
            elif strategy == "constant":
                frame[columns] = frame[columns].fillna(operation.get("value"))
            else:
                raise ValueError(f"Unsupported fill strategy: {strategy}")
        elif kind == "select_columns":
            columns = operation.get("columns", [])
            if not columns:
                raise ValueError("select_columns requires at least one column.")
            _require_columns(frame, columns)
            frame = frame.loc[:, columns].copy()
        elif kind == "rename_columns":
            mapping = operation.get("mapping", {})
            _require_columns(frame, list(mapping))
            renamed = [mapping.get(c, c) for c in frame.columns]
            if len(set(renamed)) != len(renamed) or any(not str(c).strip() for c in renamed):
                raise ValueError("Renamed columns must remain unique and non-empty.")
            frame = frame.rename(columns=mapping)
        else:
            raise ValueError(f"Unsupported preprocessing operation: {kind!r}.")
    return frame
