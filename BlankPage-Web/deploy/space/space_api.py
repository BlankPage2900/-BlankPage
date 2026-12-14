"""Read-only Space entry point. Never expose the full application by default."""
from starlette.applications import Starlette
from starlette.responses import JSONResponse
from starlette.routing import Route

from app import bandgap, materials
from api.learning import curriculum


def status(request):
    return JSONResponse({"service": "blankpage-learning", "read_only": True})


def guest(request):
    return JSONResponse({"error": "Sign in to continue."}, status_code=401,
                        headers={"Cache-Control": "no-store"})


app = Starlette(routes=[
    Route("/", status),
    Route("/api/session", guest),
    Route("/api/materials", materials),
    Route("/api/bandgap", bandgap),
    Route("/api/learning/curriculum", curriculum),
])
