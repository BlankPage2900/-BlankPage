import json
import re
from io import BytesIO
from pathlib import Path
from secrets import token_hex
from threading import Lock

import pandas as pd
from starlette.concurrency import run_in_threadpool
from starlette.requests import Request
from starlette.responses import FileResponse, Response
from starlette.routing import Route

import engineering_data as datasets
from engineering_archive import ArchiveUnavailable, read_pair
from engineering_store import connect
import engineering_history as tasks
import engineering_projects as projects
from api.common import ApiError, bounded_body, json_body, require_origin, response, string_field
from api.session import current_user
from engineering_storage import project_storage_path

PROJECT_FIELDS = ("project_id", "name", "description", "created_at", "updated_at", "last_opened_at")
DATASET_FIELDS = ("dataset_id", "project_id", "name", "format", "created_at", "content_hash", "metadata")
TASK_FIELDS = ("task_id", "project_id", "module", "title", "status", "approval_status", "created_at", "updated_at")
MATERIALS_CSV = Path(__file__).resolve().parents[1] / "materials.csv"
chart_lock = Lock()


def projection(row: dict, fields: tuple[str, ...]) -> dict:
    return {key: row[key] for key in fields if key in row}


def owned_project(request: Request) -> tuple[str, str, dict]:
    user_id = current_user(request)["user_id"]
    project_id = request.path_params["project_id"]
    try:
        project = projects.get_project(user_id, project_id)
    except (KeyError, ValueError) as error:
        raise ApiError(404, "Project not found.") from error
    return user_id, project_id, project


def project_list(request: Request):
    user_id = current_user(request)["user_id"]
    return response([projection(row, PROJECT_FIELDS) for row in projects.list_projects(user_id)])


def create(user_id: str, name: str, description: str):
    try:
        project = projects.create_project(user_id, name, description=description)
    except ValueError as error:
        raise ApiError(422, str(error)) from error
    return response(projection(project, PROJECT_FIELDS), 201)


async def new_project(request: Request):
    payload = await json_body(request)
    user = await run_in_threadpool(current_user, request)
    return await run_in_threadpool(
        create, user["user_id"], string_field(payload, "name", 100),
        string_field(payload, "description", 1000, default=""),
    )


def read_project(request: Request):
    return response(projection(owned_project(request)[2], PROJECT_FIELDS))


def open_project(request: Request):
    require_origin(request)
    user_id, project_id, _ = owned_project(request)
    project = projects.open_project(user_id, project_id)
    return response(projection(project, PROJECT_FIELDS) | {"workspace_view": json.loads(project["workspace_view_json"])})


def save_view(request, payload):
    owner, project, _ = owned_project(request)
    screen = string_field(payload, "screen", 32)
    if screen not in {"dataset", "project-files", "models", "prediction", "graphs", "planning"}:
        raise ApiError(422, "Invalid project screen.")
    asset = string_field(payload, "dataset", 100, default="")
    if asset:
        try:
            if datasets.get_dataset(owner, asset)["project_id"] != project:
                raise KeyError(asset)
        except KeyError as exc:
            raise ApiError(404, "Dataset not found.") from exc
    view = {"screen": screen, "dataset": asset}
    projects.save_workspace_view(owner, project, view)
    return response(view)


async def bookmark(request):
    return await run_in_threadpool(save_view, request, await json_body(request))


def dataset_list(request: Request):
    user_id, project_id, _ = owned_project(request)
    rows = datasets.search_datasets(user_id, project_id=project_id)
    return response([projection(row, DATASET_FIELDS) for row in rows])


def save_dataset(user_id: str, project_id: str, filename: str, content: bytes, *, important=False):
    try:
        record = datasets.upload_dataset(user_id, project_id, filename, content, important=important)
    except ArchiveUnavailable as error:
        raise ApiError(503, "Local archive unavailable.") from error
    except ValueError as error:
        raise ApiError(422, str(error)) from error
    except RuntimeError as error:
        if filename.lower().endswith(".xlsx") and "openpyxl" in str(error):
            raise ApiError(422, "XLSX import requires openpyxl on the server.") from error
        raise
    return response(projection(record, DATASET_FIELDS), 201)


async def upload_important(request: Request):
    return await upload_dataset(request, important=True)


async def upload_dataset(request: Request, *, important=False):
    require_origin(request)
    await run_in_threadpool(owned_project, request)
    filename = request.query_params.get("filename", "")
    if not filename or len(filename) > 255 or any(char in filename for char in ("/", "\\", "\0")):
        raise ApiError(422, "Provide a filename without a directory.")
    if request.headers.get("content-type", "").split(";", 1)[0].lower() != "application/octet-stream":
        raise ApiError(415, "Send dataset bytes as application/octet-stream.")
    content = await bounded_body(request, datasets.MAX_UPLOAD_BYTES)
    # A slow request body may outlive the session that started the upload.
    user_id, project_id, _ = await run_in_threadpool(owned_project, request)
    return await run_in_threadpool(save_dataset, user_id, project_id, filename, content, important=important)


def import_materials(request: Request):
    require_origin(request)
    user_id, project_id, _ = owned_project(request)
    return save_dataset(user_id, project_id, MATERIALS_CSV.name, MATERIALS_CSV.read_bytes())


def restore_working(request: Request):
    require_origin(request)
    user_id, project_id, _ = owned_project(request)
    try:
        datasets.restore_working(user_id, project_id, request.path_params["dataset_id"],
                                 recheck=lambda: current_user(request)["user_id"])
    except PermissionError as error:
        raise ApiError(403, "Project access changed.") from error
    except (ArchiveUnavailable, OSError, ValueError) as error:
        raise ApiError(409, "Local archive unavailable.") from error
    return response({"restored": True})


def project_frame(user_id: str, project_id: str, dataset_id: str):
    try:
        row = datasets.get_dataset(user_id, dataset_id)
        if row["project_id"] != project_id:
            raise KeyError(dataset_id)
        frame = datasets.load_dataset(user_id, dataset_id, expected_hash=row["content_hash"])
    except KeyError as error:
        raise ApiError(404, "Dataset not found.") from error
    except FileNotFoundError as error:
        raise ApiError(409, "The dataset file is missing.") from error
    except ArchiveUnavailable as error:
        raise ApiError(409, "Local archive unavailable.") from error
    except ValueError as error:
        raise ApiError(409, str(error)) from error
    return row, frame


def inspect_dataset(request: Request):
    user_id, project_id, _ = owned_project(request)
    row, frame = project_frame(user_id, project_id, request.path_params["dataset_id"])
    scope = (user_id, project_id, row["dataset_id"])
    archive = "none"
    with connect() as db:
        marked = db.execute("""SELECT 1 FROM engineering_dataset_history
            WHERE owner_user_id=? AND dataset_id=? AND action='important-upload'
            UNION ALL SELECT 1 FROM engineering_archives WHERE owner_user_id=? AND dataset_id=?""",
            (user_id, row["dataset_id"]) * 2).fetchone()
        if marked:
            try:
                read_pair(db, *scope)
                archive = "verified"
            except ArchiveUnavailable:
                archive = "unverified"
    if owned_project(request)[:2] != scope[:2]:
        raise ApiError(403, "Project access changed.")
    return response(projection(row, DATASET_FIELDS) | {
        "archive": archive,
        "inspection": datasets.inspect_frame(frame),
        "preview": json.loads(frame.head(100).to_json(orient="records", date_format="iso")),
    })


def markdown(request: Request):
    owner, project, _ = owned_project(request)
    _, frame = project_frame(owner, project, request.path_params["dataset_id"])
    if frame.size > 100000:
        raise ApiError(413, "Markdown export is limited to 100,000 cells.")

    def line(values):
        def escape(value):
            return "".join(c if c.isalnum() or c == " " else f"&#{ord(c)};" for c in str(value))
        return "| " + " | ".join(map(escape, values)) + " |\n"

    lines = [line(frame.columns), "|" + "---|" * len(frame.columns) + "\n"]
    size = len(lines[0]) + len(lines[1])
    for row in frame.astype(object).where(frame.notna(), "").itertuples(index=False, name=None):
        if any(len(str(v)) > 16000 for v in row):
            raise ApiError(413, "Cell too large for Markdown.")
        lines.append(line(row))
        size += len(lines[-1])
        if size > 4000000:
            raise ApiError(413, "Markdown export too large.")
    if owned_project(request)[:2] != (owner, project):
        raise ApiError(403, "Session changed.")
    return Response("".join(lines), media_type="text/markdown",
                    headers={"Content-Disposition": 'attachment; filename="dataset.md"', "Cache-Control": "no-store"})


def save_chart(request: Request, payload: dict):
    from dataset_charts import plot_frame

    user_id, project_id, _ = owned_project(request)
    dataset_id = string_field(payload, "dataset_id", 100)
    x = string_field(payload, "x", 2000)
    y = string_field(payload, "y", 2000)
    kind = string_field(payload, "kind", 16)
    row, frame = project_frame(user_id, project_id, dataset_id)
    title = string_field(payload, "title", 200, default=row["name"][:200])
    if x == y or x not in frame or y not in frame or not pd.api.types.is_numeric_dtype(frame[y]):
        raise ApiError(422, "Choose distinct dataset columns and a numeric Y axis.")
    if kind not in {"Scatter", "Line", "Bar"}:
        raise ApiError(422, "Choose Scatter, Line, or Bar.")
    image = BytesIO()
    try:
        with chart_lock:
            figure = plot_frame(frame.replace([float("inf"), float("-inf")], float("nan")), x, y, kind, title)
            figure.savefig(image, format="png", dpi=160)
    except (ValueError, TypeError) as error:
        raise ApiError(422, "Could not plot the selected dataset columns.") from error
    # Rendering may have waited on another request before acquiring chart_lock.
    if owned_project(request)[:2] != (user_id, project_id):
        raise ApiError(403, "Project access changed.")
    graph_id = "graph_" + token_hex(12)
    path = project_storage_path(user_id, project_id) / f"{graph_id}.png"
    with path.open("xb") as graph:
        graph.write(image.getbuffer())
    return response({
        "graph_id": graph_id,
        "download_url": str(request.url_for("download_chart", project_id=project_id, graph_id=graph_id).path),
    }, 201)


async def chart(request: Request):
    return await run_in_threadpool(save_chart, request, await json_body(request))


def graph_history(request: Request):
    owner, project, _ = owned_project(request)
    folder = project_storage_path(owner, project)
    items = []
    for path in folder.glob("graph_*.png"):
        if (re.fullmatch(r"graph_[a-f0-9]{24}", path.stem)
                and path.resolve() == path and path.is_file()):
            items.append({"id": path.stem, "created": path.stat().st_mtime})
    return response(sorted(items, key=lambda item: item["created"], reverse=True)[:100])


def download_chart(request: Request):
    user_id, project_id, _ = owned_project(request)
    graph_id = request.path_params["graph_id"]
    hex_id = graph_id.removeprefix("graph_")
    if not graph_id.startswith("graph_") or len(hex_id) != 24 or not all(c in "0123456789abcdef" for c in hex_id):
        raise ApiError(404, "Graph not found.")
    folder = project_storage_path(user_id, project_id)
    path = folder / f"{graph_id}.png"
    if path.resolve() != path or not path.is_file():
        raise ApiError(404, "Graph not found.")
    return FileResponse(path, media_type="image/png", filename=path.name, headers={"Cache-Control": "no-store"})


def task_list(request: Request):
    user_id = current_user(request)["user_id"]
    project_id = request.query_params.get("project_id")
    return response([projection(row, TASK_FIELDS) for row in tasks.list_tasks(user_id, project_id=project_id)])


def read_task(request: Request):
    user_id = current_user(request)["user_id"]
    try:
        task = tasks.get_task(request.path_params["task_id"], user_id)
    except (KeyError, PermissionError) as error:
        raise ApiError(404, "Task not found.") from error
    return response(projection(task, TASK_FIELDS))


routes = [
    Route("/api/projects", project_list),
    Route("/api/projects", new_project, methods=["POST"]),
    Route("/api/projects/{project_id}", read_project),
    Route("/api/projects/{project_id}/open", open_project, methods=["POST"]),
    Route("/api/projects/{project_id}/view", bookmark, methods=["POST"]),
    Route("/api/projects/{project_id}/datasets", dataset_list),
    Route("/api/projects/{project_id}/datasets", upload_dataset, methods=["POST"]),
    Route("/api/projects/{project_id}/datasets/important", upload_important, methods=["POST"]),
    Route("/api/projects/{project_id}/datasets/import-materials", import_materials, methods=["POST"]),
    Route("/api/projects/{project_id}/datasets/{dataset_id}", inspect_dataset),
    Route("/api/projects/{project_id}/datasets/{dataset_id}/markdown", markdown),
    Route("/api/projects/{project_id}/datasets/{dataset_id}/restore-working", restore_working, methods=["POST"]),
    Route("/api/projects/{project_id}/graphs", chart, methods=["POST"]),
    Route("/api/projects/{project_id}/graphs", graph_history),
    Route("/api/projects/{project_id}/graphs/{graph_id}", download_chart),
    Route("/api/tasks", task_list),
    Route("/api/tasks/{task_id}", read_task),
]
