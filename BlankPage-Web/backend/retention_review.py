"""Local retention review. No scheduler, network, file mutation or deletion capabilities."""
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import hashlib
import json
from pathlib import Path
import re
import sqlite3

from engineering_storage import project_storage_path
from engineering_store import database_path
from engineering_archive import encrypted_working, working_bytes, read_pair, ArchiveUnavailable


@dataclass(frozen=True, order=True)
class Copy:
    owner: str
    project: str
    asset: str
    version: str
    digest: str
    kind: str
    created: datetime | None = None
    temporary: bool = False
    referenced: bool | None = None
    protected: bool = False

    @property
    def identity(self):
        return self.owner, self.project, self.asset, self.kind

    def verified(self):
        return bool(self.version and re.fullmatch("[0-9a-f]{64}", self.digest))


def verify_pair(owner, project, original, processed, *, original_bytes, processed_bytes):
    """Verify two independently supplied versions. No backup or encryption assertion."""
    if not owner or not project or not original.asset:
        return False
    if original.kind != "original" or processed.kind != "processed":
        return False
    if original.identity[:3] != processed.identity[:3]:
        return False
    if original.identity[:2] != (owner, project):
        return False
    return all(item.verified() and isinstance(raw, bytes) and bool(raw)
               and hashlib.sha256(raw).hexdigest() == item.digest
               for item, raw in ((original, original_bytes), (processed, processed_bytes)))


def _digest(path, scope, expected):
    # Do not follow links, read alternate locations, or treat a changing file as stable.
    if path.resolve() != path or not path.is_file() or path.stat().st_nlink != 1:
        return ""
    before = path.stat()
    with path.open("rb") as stream:
        if encrypted_working(path, scope[2]):
            try:
                working_bytes(stream.read(), scope, expected, decrypt=True)
            except ArchiveUnavailable as exc:
                raise ValueError("Working copy not verified") from exc
            result = expected
        else:
            result = hashlib.file_digest(stream, "sha256").hexdigest()
    after = path.stat()
    if (before.st_ino, before.st_size, before.st_mtime_ns) != (
            after.st_ino, after.st_size, after.st_mtime_ns):
        return ""
    return result


def project_inventory(owner, project):
    """Caller supplies a trusted session principal. Never initialize or migrate storage."""
    path = database_path()
    if (not owner or not re.fullmatch(r"project_[a-f0-9]{24}", project)
            or path.resolve() != path or not path.is_file()):
        raise PermissionError("Inventory unavailable")
    db = sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)
    try:
        db.execute("BEGIN")
        args = (owner, project)
        scope = " WHERE owner_user_id=? AND project_id=?"
        if not db.execute("SELECT 1 FROM engineering_projects" + scope, args).fetchone():
            raise PermissionError("Inventory unavailable")
        rows = db.execute("SELECT dataset_id,file_path,content_hash,created_at,source_dataset_id "
                          "FROM engineering_datasets" + scope, args).fetchall()
        # A local child proves use. Absence cannot rule out graphs or external copies.
        sources = {row[4] for row in rows if row[4]}
        marked = {r[0] for r in db.execute(
            "SELECT h.dataset_id FROM engineering_dataset_history h "
            "JOIN engineering_datasets d ON h.dataset_id=d.dataset_id "
            "WHERE h.owner_user_id=? AND d.project_id=? AND h.action='important-upload'", args)}
        archived = []
        if db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='engineering_archives'").fetchone():
            marked.update(r[0] for r in db.execute("SELECT dataset_id FROM engineering_archives" + scope, args))
        for asset in marked:
            try:
                values = read_pair(db, owner, project, asset)
            except ArchiveUnavailable as exc:
                raise ValueError("Protected archive unavailable. Batch blocked") from exc
            for kind, raw in zip(("original", "processed"), values):
                digest = hashlib.sha256(raw).hexdigest()
                archived.append(Copy(owner, project, asset, digest, digest, kind, protected=True))
    finally:
        db.close()
    root = project_storage_path(owner, project)
    seen, copies = set(), archived
    for asset, location, expected, stamp, _ in rows:
        file = Path(location)
        valid = file.parent == root and file.name.startswith(asset + "_")
        actual = _digest(file, (owner, project, asset), expected) if valid else ""
        if encrypted_working(file, asset) and (asset not in marked or not actual):
            raise ValueError("Protected working copy unavailable")
        if valid:
            seen.add(file)
        try:
            created = datetime.fromisoformat(stamp)
        except (TypeError, ValueError):
            created = None
        copies.append(Copy(owner, project, asset, expected, actual if actual == expected else "",
                           "working" if asset in marked else "processed", created,
                           referenced=True if asset in sources else None))
    if root.exists():
        for file in root.iterdir():
            if file in seen:
                continue
            kind = "unknown"
            if re.fullmatch(r"graph_[a-f0-9]{24}\.png", file.name):
                kind = "graph"
            elif file.suffix == ".bak" or ".rollback." in file.name:
                kind = "backup"
            # No proven origin, expiry or reference state. Never infer age from mtime.
            key = hashlib.sha256(file.name.encode()).hexdigest()
            copies.append(Copy(owner, project, key, "", "", kind))
    return tuple(sorted(copies, key=lambda item: item.identity))


def _utc(value):
    if value.utcoffset() is None:
        raise ValueError("An explicit time zone is required")
    return value.astimezone(timezone.utc)


def interval(anchor, number):
    if type(number) is not int or number < 0:
        raise ValueError("Invalid cycle")
    start = _utc(anchor) + timedelta(days=10 * number)
    return start, start + timedelta(days=10)


@dataclass(frozen=True)
class Review:
    scope: tuple
    cycle: tuple
    candidates: tuple
    excluded: tuple
    protected: tuple
    fingerprint: str


def preview(owner, project, copies, important, *, anchor, number, now):
    """Pure preview for one closed interval. No carry-over without a separate review."""
    start, end = interval(anchor, number)
    if _utc(now) < end or not owner or not project:
        raise ValueError("Incomplete cycle or scope")
    items = tuple(sorted(copies, key=lambda item: item.identity))
    if any(c.identity[:2] != (owner, project) for c in items):
        raise PermissionError("Mixed scope")
    if len({c.identity for c in items}) != len(items):
        raise ValueError("Ambiguous copy")
    important = frozenset(important).union(c.asset for c in items if c.protected)
    protected = []
    for asset in sorted(important):
        pair = [c for c in items if c.asset == asset and c.kind in ("original", "processed")]
        if len(pair) != 2 or not all(c.verified() for c in pair):
            raise ValueError("Protection incomplete. Batch blocked")
        protected.extend((c.identity, c.version, c.digest) for c in pair)
    candidates, excluded = [], []
    for c in items:
        if c.asset in important and c.kind in ("original", "processed"):
            reason = "protected"
        elif c.referenced is True:
            reason = "reference"
        elif c.kind not in ("processed", "temporary", "graph") or c.temporary is not True:
            reason = "classification"
        elif not c.verified() or c.created is None or c.created.utcoffset() is None:
            reason = "unverified"
        elif c.referenced is not False:
            reason = "reference"
        elif not start <= _utc(c.created) < end:
            reason = "outside-cycle"
        else:
            candidates.append((c.identity, c.version, c.digest))
            continue
        excluded.append((c.identity, reason, c.version, c.digest))
    payload = ((owner, project), (start.isoformat(), end.isoformat()), tuple(candidates),
               tuple(excluded), tuple(protected))
    fingerprint = hashlib.sha256(json.dumps(payload).encode()).hexdigest()
    return Review(*payload, fingerprint)


def recheck(previous, current):
    if previous != current:
        raise ValueError("Review changed. Stop batch")


def coverage(results):
    """A request receipt or a trash event never proves permanent erasure."""
    states = tuple(results)
    if not states or any(s not in {"requested", "accepted", "pending", "unknown",
                                   "uncontrolled", "failed", "trashed", "erased"} for s in states):
        return "unknown"
    if "failed" in states:
        return "partial-failure" if len(set(states)) > 1 else "failed"
    if all(s == "erased" for s in states):
        return "listed-copies-erased"
    return "incomplete"


def restore_allowed(copy, *, removed, evidence_complete):
    # Missing disposition history must never be interpreted as an empty history.
    return (evidence_complete is True and removed is not None and copy.verified()
            and (copy.identity, copy.version) not in removed)


class ReviewDiary:
    """Process-local dry-run events. No free text, paths, file contents or credentials."""
    def __init__(self):
        self._events = {}

    def begin(self, review, now):
        key = (review.scope, review.fingerprint)
        self._events.setdefault(key, (_utc(now), "intent", None))

    def finish(self, review, now, outcome):
        if outcome not in ("previewed", "stopped", "failed"):
            raise ValueError("Unsupported outcome")
        key = (review.scope, review.fingerprint)
        started, state, _ = self._events[key]
        if state == outcome:
            return
        if state != "intent" or _utc(now) < started:
            raise ValueError("Invalid transition")
        self._events[key] = (started, outcome, _utc(now))

    def records(self, owner, project):
        return tuple((key, *value) for (scope, key), value in self._events.items()
                     if scope == (owner, project))


@dataclass(frozen=True)
class SimulationGrant:
    scope: tuple
    fingerprint: str
    expires: datetime
    action: str
    revoked: bool = False


class Rehearsal:
    """Single-process fixture, no execution callback. Preview and simulation are separate."""
    def __init__(self):
        self._current = {}
        self._started = set()

    def publish_preview(self, review):
        self._current[review.scope, review.cycle] = review

    def simulate(self, review, grant, now, snapshots):
        if (not grant or grant.revoked or grant.action != "trash"
                or grant.scope != review.scope or grant.fingerprint != review.fingerprint
                or _utc(grant.expires) <= _utc(now)):
            return "no-authority", 0
        if self._current.get((review.scope, review.cycle)) != review:
            return "stale", 0
        if review.fingerprint in self._started:
            return "reconcile", 0
        self._started.add(review.fingerprint)
        observed = iter(snapshots)
        count = 0
        for _ in review.candidates:
            if next(observed, None) != review:
                return "stopped", count
            count += 1
            if next(observed, None) != review:
                return "stopped", count
        return "simulated", count


