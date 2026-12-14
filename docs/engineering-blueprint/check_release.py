"""Offline review of independent release evidence. Never changes a running service."""
from dataclasses import dataclass
from pathlib import Path
import csv
import re


@dataclass(frozen=True)
class Evidence:
    feature: str
    build: str
    acceptance: str
    authorization: str
    rollback: str
    rollback_owner: str
    rollback_test: str
    expires: int


def check(feature, build, records, *, now, revoked):
    """Inputs are independently verified receipts, not free-form user approvals."""
    if not re.fullmatch(r"BP-(0[1-9]|1[0-9]|2[0-2])", feature):
        return False
    if not re.fullmatch(r"[a-f0-9]{64}", build) or revoked is None:
        return False
    match = [r for r in records if (r.feature, r.build) == (feature, build)]
    if len(match) != 1:
        return False
    row = match[0]
    receipts = (row.acceptance, row.authorization, row.rollback_test)
    return (all(x.strip() for x in (*receipts, row.rollback, row.rollback_owner))
            and len(set(receipts)) == 3 and not set(receipts).intersection(revoked)
            and row.expires > now)


def audit():
    with Path(__file__).with_name("release-review.csv").open(encoding="utf8", newline="") as f:
        rows = list(csv.DictReader(f))
    if [row["id"] for row in rows] != [f"BP-{n:02}" for n in range(1, 23)]:
        raise ValueError("Missing, duplicated or reordered task")
    for row in rows:
        if row["release"] != "hold" or not row["missing"].strip() or not row["rollback"].strip():
            raise ValueError("No authorized live evidence source for " + row["id"])
    return len(rows)


if __name__ == "__main__":
    print(audit(), "features held. No deployment performed.")
