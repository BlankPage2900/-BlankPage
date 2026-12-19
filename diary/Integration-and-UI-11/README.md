> Historical snapshot of `BlankPage-Web/README.md` · Record date Unknown

# BlankPage-Web · 空白

[Agent architecture, permissions and Komori’s role](../Architecture-and-skills/AGENT-GOVERNANCE.md) · PD-001–PD-005 · Planning only

See the [frontend migration inventory and audit](../Integration-and-UI-11/MIGRATION.md) for the original navigation and outstanding service dependencies. Open `/?preview=1` for the presentation tour, including API Management.

See the [Phase 10 build and verification report](../Integration-and-UI-11/FINAL-BUILD-REPORT.md) for the tested local workflows and remaining release blockers.

「一个平台，一片天空，一张白纸。」

BlankPage-Web pairs a React, TypeScript, and Vite frontend with a Python ASGI API. The Varshni workflow calculates temperature-dependent semiconductor band gaps with the original implementation and coefficient table. Additional backend endpoints are listed below. The React integration status is tracked separately in the migration audit.

## Source assessment

This assessment uses the local `OneDrive/semiconTeacher/teachSemicon1` snapshot. The GitHub revision still needs verification.

| Area | Reuse | Adaptation |
| --- | --- | --- |
| Shared science | `blankpage_shared/bandgap.py` and `varshin_use.csv` are migrated. `material_data.py`, `material_lookup.py`, `material_plot.py`, and `materials.csv` are candidates for Frank. | Serialize results through API contracts and keep generated charts in private artifact storage. |
| Frank | `learning_teacher.py`, `learning_llm.py`, `learning_curriculum.py`, and `learning_memory.py`. | Replace `learning_ui.py` and Streamlit conversation state. Adapt Gemini configuration and keep the API key server-side. |
| Engineering Workspace | `engineering_projects.py`, `engineering_data.py`, `engineering_store.py`, `engineering_storage.py`, `engineering_permissions.py`, and `engineer_predictor.py`. | Replace Streamlit views and split UI code from `engineering_models.py` and `engineer_graphs.py` before exposing services. |
| Miru | `engineer_planning.py`, `engineering_executor.py`, and `engineer_task_control.py`. | Run persisted jobs from authenticated API calls. Preserve allowlisted tools, user confirmation, permission checks, and task controls. |
| Accounts | `blankpage_shared/accounts.py`, including its PBKDF2 verification and legacy user IDs. | Replace `web_app.py` sign-in with server-managed sessions and a concurrent account store. Import existing accounts only through a dedicated data migration. |
| UI and verification | Refer to the Figma design when available, the legacy `blank_page_ui.py`, `assets/blank-page.css`, and the learning, account, planning, and engineering tests. | Implement React views and exercise the API in a browser. Port tests as their covered services move. |

The legacy app stores account records in JSON, progress and engineering records in SQLite, and uploads, plots, and trained models on disk. This first workflow reads a bundled CSV and needs no persistent user storage.

The current backend requires pandas, scikit-learn, Starlette, and Uvicorn. Frank and engineering workflows also use Google Gen AI, Matminer, NumPy, Matplotlib, and XGBoost. Excel support requires openpyxl. Verify external dataset availability and native-library compatibility before deploying those workflows.

## Migration stages

1. **Materials API and browser workflow.** Reuse the original Varshni calculation and coefficient data. Verify valid results, invalid requests, and the frontend-to-API request path.
2. **Account boundary and Frank.** Establish authenticated sessions, port conversation and course flow, and verify independent chapter progress, graph exports, and isolation between users.
3. **Engineering Workspace.** Port the project catalog, dataset ingestion and versioning, confirmed model training, stored-model prediction, and chart export. Exercise cross-account access checks and preserve dataset provenance.
4. **Miru and supporting workflows.** Preserve approval, allowlisted execution, task control, restart recovery, private memory, history, knowledge publication, magazine review, and emergency recovery. Use the existing regression scenarios to check parity.
5. **Cloudflare staging.** Validate the Figma design at desktop and mobile widths and verify API routing, persistence, and restart recovery on the hosted stack before a public release.

## Run locally

With Python 3.12, from `backend/`:

```sh
python -m venv .venv
# Activate the environment for your shell.
python -m pip install -r requirements.txt
python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

With Node.js 22.12 or newer, from `frontend/`:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The dev server proxies `/api/` to Python. The linked Figma file’s desktop frame is a blank white canvas with one invisible text layer, so the calculator uses a provisional layout based on the requested BlankPage branding and spacing.

## Gemini credentials

Supply two distinct secrets to the Python backend. Keep them out of the frontend build, browser, request bodies, version control and diagnostic logs.

| Backend agent | Environment variable |
| --- | --- |
| Miru | `GEMINI_API_KEY_MAIN` |
| Frank | `GEMINI_API_KEY_MAIN` |
| Komori, including UI/UX Pro and UI/UX Auditor | `GEMINI_API_KEY_KOMORI` |

For local development, put these two assignments in the ignored repository-root `.env` using your own values. Use the ASCII period in the filename. Leave generic Google key variables unset.

```dotenv
GEMINI_API_KEY_MAIN=
GEMINI_API_KEY_KOMORI=
```

From `BlankPage-Web/backend`, after installing requirements, load that file explicitly with

```sh
python -m uvicorn app:app --host 127.0.0.1 --port 8000 --env-file ../../.env
```

The original startup command works with process environment variables. Existing process values take precedence over the file. In deployment, inject secrets at runtime and keep them out of container images. Restart after rotating credentials.

The [Gemini helper](../../BlankPage-Web/backend/blankpage_shared/gemini.py) opens a separate client for each call. Backend code must authorize the operation first and supply a fixed `Agent` identity. Never accept an agent selector from a browser. Credential selection grants no access to tools, source files or user data.

The engineering tool check verifies Miru’s local configuration without sending data to Google. Google validates the credential on an actual request. Missing, malformed or rejected credentials raise an agent-specific configuration error without trying another key. Logs distinguish requests by agent and outcome. Keep HTTP body and header tracing disabled.

This checkout has no live Gemini generation routes. The helper does not activate agents or Skills. Run the offline SDK tests from `backend/` with `python -m unittest discover -s tests -v`.

## Backend API and deployment

See the [release inventory and acceptance checklist](../Deployment/RELEASE-CANDIDATE.md)
for production capabilities, test boundaries and local model limits.

The backend defaults to an ignored `backend/data/` directory. Set `BLANKPAGE_DATA_ROOT` to a dedicated writable directory or volume for this application. Its account JSON store is serialized within one Python process. Use one Uvicorn worker with this storage arrangement. Keep legacy databases and uploads separate from this runtime unless a data migration is approved.

| Endpoint | Behavior |
| --- | --- |
| GET `/api/materials`, `/api/bandgap` | Original calculator contract and validation |
| POST `/api/accounts` | Closed at both the Worker and Starlette. Existing accounts only. |
| GET / POST `/api/chat/permission`, POST `/api/chat` | Owner-controlled, separately confirmed single-turn text. Requires operator opt-in and server-side provider configuration. |
| GET / POST / DELETE `/api/session` | Read profile, sign in, or sign out. Sign-in accepts `username` and `password`. |
| GET / POST `/api/projects` | List owned projects or create one using `name` and optional `description`. |
| GET `/api/projects/{project_id}`, POST `/api/projects/{project_id}/open` | Read owned project metadata or open it and return the stored workspace view. |
| POST `/api/projects/{project_id}/view` | Save a validated project screen and optional owned dataset. |
| GET / POST `/api/projects/{project_id}/plans` | Inspect plans and linear runs, prepare an action, review, reject or explicitly approve execution. |
| GET / POST `/api/projects/{project_id}/datasets` | List owned datasets or upload bytes with `Content-Type: application/octet-stream` and a URL-encoded `filename` query parameter. XLSX requires optional openpyxl. |
| POST `/api/projects/{project_id}/datasets/import-materials` | Import the bundled public materials table into an owned project. |
| GET `/api/projects/{project_id}/datasets/{dataset_id}` | Inspect an owned dataset and preview up to 100 rows. |
| POST `.../datasets/important`, POST `.../datasets/{dataset_id}/restore-working` | Archive an upload on Windows or restore a missing working file without overwriting. |
| GET `.../datasets/{dataset_id}/markdown`, GET `.../graphs` | Download a bounded Markdown table or list saved project PNGs. |
| POST `/api/projects/{project_id}/graphs`, GET `/api/projects/{project_id}/graphs/{graph_id}` | Save and download a dataset PNG. The JSON request supplies `dataset_id`, `x`, `y`, and `kind` (Scatter, Line, Bar), with optional `title`. |
| GET `/api/learning/curriculum`, GET `/api/learning/progress`, POST `/api/learning/chapter` | Read the original curriculum, read signed-in progress, or select an unlocked chapter using `chapter`. |
| POST `/api/learning/understood` | Advance the selected chapter at the current topic index exactly once. |
| GET `/api/magazine` | Read published articles and approved shared fun facts. |
| GET `/api/tasks`, `/api/tasks/{task_id}` | Read signed-in task records. This phase does not launch or control workers over HTTP. |

For production follow [Architecture B](../Deployment/V0-DEPLOYMENT.md). Render hosts the frontend. Cloudflare routes same-origin API requests through Access and a named tunnel to the protected Windows gateway. The development app:app entry point must stay disconnected from the tunnel.

Before deploying the stateful workflows, provision durable account, project, job, and artifact storage. Exercise restart recovery and access isolation before enabling workspace operations. Keep runtime data and deployment secrets outside Git.
