import math

from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route

from api.common import ApiError, error_response
from api.learning import routes as learning_routes
from api.projects import routes as project_routes
from api.session import routes as session_routes
from api.workflows import routes as workflow_routes
from api.chat import routes as chat_routes

from blankpage_shared.bandgap import predict_bandgap_varshni, varshin_df


def materials(request: Request) -> JSONResponse:
    rows = varshin_df[["formula", "Valley"]].drop_duplicates()
    options = [
        {"formula": formula, "valleys": group["Valley"].tolist()}
        for formula, group in rows.groupby("formula")
    ]
    return JSONResponse(options)


def bandgap(request: Request) -> JSONResponse:
    formula = request.query_params.get("formula", "").strip()
    valley = request.query_params.get("valley", "Gamma").strip()
    try:
        temperature = float(request.query_params.get("temperature", ""))
        result = predict_bandgap_varshni(formula, temperature, valley)
        if not math.isfinite(result):
            raise ValueError("The calculation did not produce a finite value.")
    except (ValueError, ArithmeticError) as error:
        return JSONResponse({"error": str(error)}, status_code=422)

    return JSONResponse(
        {"formula": formula, "temperature": temperature, "valley": valley, "bandgapEv": result}
    )


app = Starlette(routes=[
    Route("/api/materials", materials),
    Route("/api/bandgap", bandgap),
    *session_routes,
    *workflow_routes,
    *chat_routes,
    *project_routes,
    *learning_routes,
], exception_handlers={ApiError: error_response})
