"""Owner-reviewed, bounded project operations. No executable model deserialization."""
import json
from datetime import datetime, timezone
from secrets import token_hex
from threading import Lock
from functools import lru_cache

import numpy as np
from starlette.concurrency import run_in_threadpool
from starlette.routing import Route

import engineering_data as data
import engineering_history as history
import engineering_permissions as permissions
from engineering_store import connect
from api.common import ApiError, json_body, response, string_field
from api.projects import owned_project, project_frame
from blankpage_shared.bandgap import compare_bandgap_models

run_lock = Lock()
CLEAN = {"duplicates": {"type": "drop_duplicates"}, "missing": {"type": "drop_missing"},
         "median": {"type": "fill_missing", "strategy": "median"}}
OPS = {"train": "train_model", "compare": "train_model", "predict": "predict",
       **dict.fromkeys(CLEAN, "preprocess_dataset")}


@lru_cache(maxsize=1)
def can_compare():
    try:
        from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
        from sklearn.neural_network import MLPRegressor
        from sklearn.model_selection import train_test_split
    except (ImportError, OSError):
        return False
    return True


def runs(owner, project):
    with connect() as db:
        rows = db.execute("""SELECT r.* FROM engineering_model_runs r JOIN engineering_datasets d
            ON d.dataset_id=r.dataset_id AND d.owner_user_id=r.user_id
            WHERE r.user_id=? AND d.project_id=? ORDER BY r.created_at DESC""", (owner, project))
        return [dict(id=r["model_run_id"], dataset=r["dataset_id"], created=r["created_at"],
                     config=json.loads(r["config_json"]), metrics=json.loads(r["metrics_json"]))
                for r in rows if r["model_run_id"].startswith("linear_")]


def plans(request):
    owner, project, _ = owned_project(request)
    with connect() as db:
        rows = db.execute("""SELECT t.task_id,t.title,t.status,t.cancellation_requested_at,c.state,c.plan_json,c.steps_json
            FROM engineering_tasks t JOIN engineering_task_checkpoints c ON c.task_id=t.task_id
            WHERE t.owner_user_id=? AND t.project_id=? AND c.runner='web-v0'
            ORDER BY t.created_at DESC LIMIT 100""", (owner, project))
        items = [dict(id=r["task_id"], title=r["title"], status=r["status"], state=r["state"],
                      cancelling=bool(r["cancellation_requested_at"]),
                      plan=json.loads(r["plan_json"]), result=json.loads(r["steps_json"])) for r in rows]
    return response({"plans": items, "models": runs(owner, project), "compare": can_compare()})


def prepare(owner, project, body):
    asset = string_field(body, "dataset", 100)
    row, frame = project_frame(owner, project, asset)
    action = string_field(body, "action", 24)
    if action not in OPS:
        raise ApiError(422, "Unknown project operation.")
    if action == "compare" and not can_compare():
        raise ApiError(409, "The comparison library could not load on this host.")
    plan = dict(action=action, dataset=asset, name=row["name"], version=row["content_hash"],
                notes=string_field(body, "notes", 3000, default=""))
    if action in ("train", "compare"):
        target = "expt_gap" if action == "compare" else string_field(body, "target", 256)
        features = body.get("features")
        if (not isinstance(features, list) or not 1 <= len(features) <= 16 or
                not all(isinstance(f, str) and f in frame for f in features) or
                target not in frame or target in features or len(set(features)) != len(features)):
            raise ApiError(422, "Choose a target and 1–16 different numeric features.")
        plan.update(target=target, features=features)
    if action == "predict":
        model = next((m for m in runs(owner, project) if m["id"] == body.get("model")), None)
        if not model:
            raise ApiError(404, "Model not found.")
        plan.update(model=model["id"], features=model["config"]["features"], target=model["config"]["target"])
    if action not in CLEAN:
        if len(frame) > (2000 if action == "compare" else 20000):
            raise ApiError(413, "Too many rows for a local model run.")
        features = plan["features"] + ([] if action == "predict" else [plan["target"]])
        if any(f not in frame or frame[f].dtype.kind not in "iuf" for f in features):
            raise ApiError(422, "The selected columns must be numeric.")
        if not np.isfinite(frame[features].to_numpy(dtype=float)).all():
            raise ApiError(422, "Clean missing or infinite values before modeling.")
        if action != "predict" and len(frame) < max(20 if action == "compare" else 6, 2 * len(features)):
            raise ApiError(422, "Use more training rows or fewer features.")
    return plan, frame


def execute(owner, project, plan, frame, recheck):
    action = plan["action"]
    op = OPS[action]
    history.assert_operation_not_restricted(owner, op, project_id=project)
    payload = ({"dataset_id": plan["dataset"], "operations": [CLEAN[action]]}
               if action in CLEAN else plan)
    approval = permissions.request_approval(owner, op, payload, requester="Engineer")
    permissions.decide_approval(approval, owner, approve=True)
    if action in CLEAN:
        result = data.preprocess_dataset(owner, plan["dataset"], payload["operations"], approval_id=approval)
        return {"dataset": result["dataset_id"], "name": result["name"]}
    permissions.verify_permission(owner, op, plan, approval_id=approval)
    features, target = plan["features"], plan["target"]
    if action == "compare":
        from threadpoolctl import threadpool_limits
        with threadpool_limits(limits=1):
            return compare_bandgap_models(frame, features, jobs=1)
    x = frame[features].to_numpy(dtype=float)
    if action == "predict":
        config = next(m["config"] for m in runs(owner, project) if m["id"] == plan["model"])
        values = x @ np.asarray(config["weights"]) + config["intercept"]
        if not np.isfinite(values).all():
            raise ApiError(422, "Prediction exceeds numeric limits.")
        return {"target": target, "predictions": values.tolist()}
    y = frame[target].to_numpy(dtype=float)
    design = np.column_stack((x, np.ones(len(y))))
    validation, train = np.split(np.random.default_rng(0).permutation(len(y)), [int(np.ceil(.3 * len(y)))])
    fit, _, rank, _ = np.linalg.lstsq(design[train], y[train], rcond=None)
    if rank != design.shape[1]:
        raise ApiError(422, "Choose independent features with variation.")
    metrics = {"mae": float(np.abs(y[validation] - design[validation] @ fit).mean()), "validation_rows": len(validation)}
    config = dict(plan, weights=fit[:-1].tolist(), intercept=float(fit[-1]))
    model_id = "linear_" + token_hex(12)
    recheck()
    with connect() as db:
        db.execute("""INSERT INTO engineering_model_runs
            (model_run_id,user_id,dataset_id,config_json,metrics_json,created_at) VALUES (?,?,?,?,?,?)""",
            (model_id, owner, plan["dataset"], json.dumps(config, allow_nan=False),
             json.dumps(metrics, allow_nan=False), datetime.now(timezone.utc).isoformat()))
    return {"model": model_id, **metrics}


def change(request, body):
    owner, project, _ = owned_project(request)

    def recheck():
        if owned_project(request)[:2] != (owner, project):
            raise ApiError(403, "Session changed.")

    if not run_lock.acquire(blocking=False):
        raise ApiError(429, "Another project operation is running.")
    try:
        if "task" not in body:
            plan, _ = prepare(owner, project, body)
            title = string_field(body, "title", 200, default="").strip() or plan["action"] + " · " + plan["name"]
            recheck()
            task = history.create_task(owner, project, "Engineering", title, required_approval="engineer")
            with connect() as db:
                db.execute("""INSERT INTO engineering_task_checkpoints(task_id,state,plan_json,runner)
                    VALUES (?, 'review', ?, 'web-v0')""", (task["task_id"], json.dumps(plan)))
            return response({"id": task["task_id"]}, 201)
        task = string_field(body, "task", 100)
        with connect() as db:
            row = db.execute("""SELECT c.plan_json,c.state,t.cancellation_requested_at FROM engineering_task_checkpoints c
                JOIN engineering_tasks t ON t.task_id=c.task_id
                WHERE t.task_id=? AND t.owner_user_id=? AND t.project_id=? AND c.runner='web-v0'
                AND t.status='Awaiting Approval'""", (task, owner, project)).fetchone()
        if not row:
            raise ApiError(409, "Plan unavailable or already decided.")
        decision = body.get("decision")
        if decision == "cancel":
            return response(history.request_task_cancellation(task, owner))
        if decision == "withdraw":
            history.withdraw_task_cancellation_request(task, owner)
            return response({"withdrawn": True})
        if decision == "confirm-cancel":
            history.confirm_task_cancellation(task, owner, confirmed=True)
            return response({"cancelled": True})
        if row["cancellation_requested_at"]:
            raise ApiError(409, "Resolve the pending cancellation first.")
        if decision in ("pause", "resume"):
            state = "paused" if decision == "pause" else "review"
            with connect() as db:
                db.execute("UPDATE engineering_task_checkpoints SET state=? WHERE task_id=?", (state, task))
            return response({"state": state})
        if row["state"] != "review":
            raise ApiError(409, "Resume review first.")
        if decision == "reject":
            history.decide_task_approval(task, owner, approve=False)
            return response({"rejected": True})
        if body.get("decision") != "approve":
            raise ApiError(422, "Explicit approval required.")
        saved = json.loads(row["plan_json"])
        plan, frame = prepare(owner, project, saved)
        if plan != saved:
            raise ApiError(409, "Dataset changed. Review a new plan.")
        recheck()
        history.decide_task_approval(task, owner, approve=True)
        history.start_task(task, owner)
        try:
            result = execute(owner, project, plan, frame, recheck)
            recheck()
            with connect() as db:
                db.execute("UPDATE engineering_task_checkpoints SET state='done',steps_json=? WHERE task_id=?",
                           (json.dumps(result, allow_nan=False), task))
        except Exception:
            history.finish_task(task, owner, success=False)
            raise
        history.finish_task(task, owner, success=True)
        return response(result)
    except PermissionError as exc:
        raise ApiError(403, "Operation restricted by account policy.") from exc
    except (ValueError, KeyError, TypeError, ArithmeticError, np.linalg.LinAlgError) as exc:
        raise ApiError(422, "Check the data, columns and operation.") from exc
    finally:
        run_lock.release()


async def submit(request):
    return await run_in_threadpool(change, request, await json_body(request))


routes = [Route("/api/projects/{project_id}/plans", plans),
          Route("/api/projects/{project_id}/plans", submit, methods=["POST"])]
