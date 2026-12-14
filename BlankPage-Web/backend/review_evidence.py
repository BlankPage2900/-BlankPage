"""Offline evidence checks only. Neither supplier access nor deletion is performed here."""
from dataclasses import dataclass
from retention_review import coverage


@dataclass(frozen=True)
class Result:
    identity: tuple
    version: str
    location: str
    state: str
    receipt: str = ""


def reconcile(expected, results):
    """One result per known copy version. Subject to completeness of the input inventory."""
    expected = tuple(expected)
    keys = {(c.identity, c.version, location) for c, location in expected}
    if not keys or len(keys) != len(expected):
        return "unknown"
    states = []
    for result in results:
        key = result.identity, result.version, result.location
        if key not in keys:
            return "unknown"
        keys.remove(key)
        if result.location == "uncontrolled":
            states.append("uncontrolled")
        elif result.location not in ("local", "cloud", "provider"):
            states.append("unknown")
        elif result.state in ("erased", "trashed") and not result.receipt.strip():
            states.append("pending")
        else:
            states.append(result.state)
    if keys:
        states.append("unknown")
    return coverage(states)


def recovery_filter(owner, project, copies, *, removed, complete):
    """No writes. Fail closed for unknown records, stale aliases or mixed ownership."""
    if complete is not True or removed is None or not owner or not project:
        raise ValueError("Restore history incomplete")
    identifiers, digests = set(), set()
    for item in removed:
        if item.identity[:2] != (owner, project) or not item.verified():
            raise ValueError("Invalid disposition evidence")
        identifiers.add((item.identity, item.version))
        digests.add(item.digest)
    accepted, quarantine = [], []
    for item in copies:
        if item.identity[:2] != (owner, project):
            raise PermissionError("Mixed restore scope")
        if (not item.verified() or item.digest in digests
                or (item.identity, item.version) in identifiers):
            quarantine.append(item)
        else:
            accepted.append(item)
    return tuple(accepted), tuple(quarantine)

