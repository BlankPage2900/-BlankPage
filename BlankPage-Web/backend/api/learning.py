from starlette.concurrency import run_in_threadpool
from starlette.requests import Request
from starlette.routing import Route

from api.common import ApiError, json_body, response, string_field
from api.session import account_path, current_user
from blankpage_shared.published_content import get_learning_fun_facts, get_learning_magazines
from learning_curriculum import CHAPTERS, COURSE_INTRO, COURSE_TITLE
from learning_memory import is_complete, read_progress, select_chapter


def curriculum(request: Request):
    return response({
        "title": COURSE_TITLE, "intro": COURSE_INTRO,
        "chapters": [
            {"id": key, "title": title, "description": description, "topics": topics}
            for key, (title, description, topics) in CHAPTERS.items()
        ],
    })


def progress_for(user_id: str):
    chapter, positions = read_progress(account_path(), user_id)
    unlocked = list(CHAPTERS) if is_complete("prologue", positions) else ["prologue"]
    return response({"chapter": chapter, "positions": positions, "unlocked": unlocked})


def progress(request: Request):
    return progress_for(current_user(request)["user_id"])


def update_chapter(request: Request, chapter: str):
    user_id = current_user(request)["user_id"]
    try:
        select_chapter(account_path(), user_id, chapter)
    except ValueError as error:
        raise ApiError(422, str(error)) from error
    except PermissionError as error:
        raise ApiError(403, str(error)) from error
    return progress_for(user_id)


async def chapter_selection(request: Request):
    payload = await json_body(request)
    return await run_in_threadpool(update_chapter, request, string_field(payload, "chapter", 64))


def magazine(request: Request):
    return response({"magazines": get_learning_magazines(), "fun_facts": get_learning_fun_facts()})


routes = [
    Route("/api/learning/curriculum", curriculum),
    Route("/api/learning/progress", progress),
    Route("/api/learning/chapter", chapter_selection, methods=["POST"]),
    Route("/api/magazine", magazine),
]
