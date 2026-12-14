import json
import os

from starlette.requests import Request
from starlette.responses import JSONResponse


class ApiError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


def response(data, status: int = 200) -> JSONResponse:
    return JSONResponse(data, status_code=status, headers={"Cache-Control": "no-store"})


_ZH_ERRORS = {
    "Expected a JSON object.": "请提供 JSON 对象。",
    "Invalid username or password.": "用户名或密码错误。",
    "Sign in to continue.": "请先登录。",
    "Project access changed.": "项目访问权限已更改。",
    "This operation requires a same-origin request.": "此操作需要同源请求。",
    "Dataset not found.": "找不到数据集。",
    "Graph not found.": "找不到图表。",
    "Project not found.": "找不到项目。",
    "Task not found.": "找不到任务。",
    "The dataset file is missing.": "缺少数据集文件。",
    "The request body exceeds the size limit.": "请求内容超出大小限制。",
    "Expected application/json.": "请使用 application/json。",
    "Send dataset bytes as application/octet-stream.": "请以 application/octet-stream 发送数据集。",
    "Choose distinct dataset columns and a numeric Y axis.": "请选择不同的列，Y 轴须为数值列。",
    "Choose Scatter, Line, or Bar.": "请选择散点图、折线图或柱状图。",
    "Could not plot the selected dataset columns.": "无法绘制所选列。",
    "Provide a filename without a directory.": "文件名不能包含目录。",
    "Username and password are required.": "请填写用户名和密码。",
    "XLSX import requires openpyxl on the server.": "导入 XLSX 需要服务器安装 openpyxl。",
}


def error_response(request: Request, error: ApiError) -> JSONResponse:
    # Preserve the original error contract for clients matching known failures.
    data = {"error": str(error)}
    if request.headers.get("x-blankpage-language") == "zh":
        data["message"] = _ZH_ERRORS.get(str(error), "请求失败，请检查输入和访问权限。")
    return response(data, error.status)


def public_origin(request: Request) -> str:
    return os.getenv("BLANKPAGE_PUBLIC_ORIGIN", str(request.base_url)).rstrip("/")


def require_origin(request: Request) -> None:
    if request.headers.get("origin") != public_origin(request):
        raise ApiError(403, "This operation requires a same-origin request.")


async def bounded_body(request: Request, limit: int) -> bytes:
    content = bytearray()
    async for chunk in request.stream():
        if len(content) + len(chunk) > limit:
            raise ApiError(413, "The request body exceeds the size limit.")
        content.extend(chunk)
    return bytes(content)


async def json_body(request: Request) -> dict:
    require_origin(request)
    if request.headers.get("content-type", "").split(";", 1)[0].lower() != "application/json":
        raise ApiError(415, "Expected application/json.")
    try:
        payload = json.loads(await bounded_body(request, 16 * 1024))
    except (ValueError, UnicodeError) as error:
        raise ApiError(400, "Expected a JSON object.") from error
    if not isinstance(payload, dict):
        raise ApiError(400, "Expected a JSON object.")
    return payload


def string_field(payload: dict, name: str, limit: int, *, default=None) -> str:
    value = payload.get(name, default)
    if not isinstance(value, str) or len(value) > limit:
        raise ApiError(422, f"{name} must be text with at most {limit} characters.")
    return value
