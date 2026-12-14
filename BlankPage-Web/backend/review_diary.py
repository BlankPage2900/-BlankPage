"""Internal project previews. No HTTP grants, scheduler or disposal capability."""
from datetime import datetime, timedelta, timezone
from dataclasses import dataclass
import json
from secrets import token_hex

from engineering_store import connect
from retention_review import _utc, interval, preview, project_inventory


def _scope(db, owner, project):
    if not owner or not db.execute(
        "SELECT 1 FROM engineering_projects WHERE owner_user_id=? AND project_id=?",
        (owner, project),
    ).fetchone():
        raise PermissionError("Project unavailable")


def _stamp(value):
    return _utc(value).isoformat(timespec="microseconds")


def _now():
    return datetime.now(timezone.utc)


def _begin(owner, project, start, now):
    event = token_hex(16)
    key = owner, project, start
    with connect() as db:
        db.execute("BEGIN IMMEDIATE")
        _scope(db, owner, project)
        db.execute("""UPDATE engineering_review_diary SET state='superseded',finished_at=?
            WHERE owner_user_id=? AND project_id=? AND cycle_start=? AND state='intent'""",
                   (_stamp(now), *key))
        db.execute("""INSERT INTO engineering_review_diary
            (event_id,owner_user_id,project_id,cycle_start,started_at,expires_at,state)
            VALUES (?,?,?,?,?,?,'intent')""",
                   (event, *key, _stamp(now), _stamp(now + timedelta(days=10))))
        # Invalidate the earlier result even if we crash during the new scan.
        db.execute("""INSERT INTO engineering_previews(owner_user_id,project_id,cycle_start,event_id)
            VALUES (?,?,?,?) ON CONFLICT(owner_user_id,project_id,cycle_start)
            DO UPDATE SET event_id=excluded.event_id,fingerprint=NULL,manifest=NULL""", (*key, event))
    return event


def _finish(owner, project, event, now, review=None):
    with connect() as db:
        db.execute("BEGIN IMMEDIATE")
        _scope(db, owner, project)
        row = db.execute("""SELECT cycle_start FROM engineering_review_diary
            WHERE owner_user_id=? AND project_id=? AND event_id=? AND state='intent'
            AND started_at<=? AND expires_at>?""",
                         (owner, project, event, _stamp(now), _stamp(now))).fetchone()
        if not row:
            raise ValueError("Expired or superseded preview")
        if review is not None:
            if review.scope != (owner, project) or review.cycle[0] != row[0]:
                raise ValueError("Preview scope changed")
            changed = db.execute("""UPDATE engineering_previews SET fingerprint=?,manifest=?
                WHERE owner_user_id=? AND project_id=? AND cycle_start=? AND event_id=?""",
                (review.fingerprint, json.dumps([review.candidates, review.excluded, review.protected]),
                 owner, project, row[0], event))
            if changed.rowcount != 1:
                raise ValueError("Preview superseded")
        db.execute("UPDATE engineering_review_diary SET state=?,finished_at=? WHERE event_id=?",
                   ("failed" if review is None else "previewed", _stamp(now), event))


def prepare(owner, project, *, anchor, number):
    """Trusted local caller must supply the anchor. Never infer a historical cycle."""
    start, end = interval(anchor, number)
    now = _now()
    if now < end:
        raise ValueError("Cycle still open")
    event = _begin(owner, project, start.isoformat(), now)
    try:
        result = preview(owner, project, project_inventory(owner, project), (),
                         anchor=anchor, number=number, now=now)
    except Exception:
        _finish(owner, project, event, _now())
        raise
    _finish(owner, project, event, _now(), result)
    return event, result


class NoCurrentPreview(ValueError):
    pass


@dataclass(frozen=True)
class ReviewSchedule:
    """Explicit ISO anchor with offset. Fixed ten-day UTC intervals, no background worker."""
    anchor: datetime

    def __post_init__(self):
        object.__setattr__(self, "anchor", _utc(self.anchor))

    @classmethod
    def from_iso(cls, value):
        return cls(datetime.fromisoformat(value))

    def catch_up(self, owner, project, *, first, limit=10):
        """Caller supplies the first outstanding cycle. Reuse valid previews on retry."""
        interval(self.anchor, first)
        if type(limit) is not int or not 1 <= limit <= 100:
            raise ValueError("Invalid review limit")
        closed = (_utc(_now()) - self.anchor) // timedelta(days=10)
        results = []
        for number in range(first, min(first + limit, closed)):
            try:
                event, review = current(owner, project, anchor=self.anchor, number=number)
            except NoCurrentPreview:
                event, review = prepare(owner, project, anchor=self.anchor, number=number)
            results.append((number, event, review))
        return results


def expire_events(owner, project):
    """Explicit local maintenance. Only expired review events and their manifests."""
    with connect() as db:
        db.execute("BEGIN IMMEDIATE")
        _scope(db, owner, project)
        args = (owner, project, _stamp(_now()))
        expired = "owner_user_id=? AND project_id=? AND expires_at<=?"
        db.execute("DELETE FROM engineering_previews WHERE owner_user_id=? AND project_id=? "
                   "AND event_id IN (SELECT event_id FROM engineering_review_diary WHERE "
                   + expired + ")", (owner, project, *args))
        return db.execute("DELETE FROM engineering_review_diary WHERE " + expired, args).rowcount


def recent_events(owner, project):
    with connect() as db:
        _scope(db, owner, project)
        now = _stamp(_now())
        return [dict(row) for row in db.execute("""SELECT event_id,cycle_start,started_at,
            finished_at,state,expires_at FROM engineering_review_diary
            WHERE owner_user_id=? AND project_id=? AND started_at<=? AND expires_at>?
            AND (finished_at IS NULL OR finished_at BETWEEN started_at AND ?)
            ORDER BY started_at,event_id""", (owner, project, now, now, now))]


def current(owner, project, *, anchor, number):
    """Recheck the live inventory before returning an existing preview. No grant is issued."""
    start, _ = interval(anchor, number)
    inventory = project_inventory(owner, project)
    now = _now()
    review = preview(owner, project, inventory, (),
                     anchor=anchor, number=number, now=now)
    with connect() as db:
        _scope(db, owner, project)
        row = db.execute("""SELECT p.event_id,p.fingerprint,p.manifest FROM engineering_previews p
            JOIN engineering_review_diary d USING(event_id,owner_user_id,project_id,cycle_start)
            WHERE p.owner_user_id=? AND p.project_id=? AND p.cycle_start=?
            AND d.state='previewed' AND d.finished_at BETWEEN d.started_at AND ?
            AND d.expires_at>?""",
            (owner, project, start.isoformat(), _stamp(now), _stamp(now))).fetchone()
        if (not row or row[1] != review.fingerprint
                or row[2] != json.dumps([review.candidates, review.excluded, review.protected])):
            raise NoCurrentPreview("No current preview")
        return row[0], review

