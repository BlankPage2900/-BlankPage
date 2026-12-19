> Historical snapshot of `BlankPage-Web/INTEGRATION.md` · Record date Unknown

# Phase 0 — Repository Inspection & Integration Inventory

## Objective

Identify committed and uncommitted code, locate candidate integration sources, and establish what must be preserved before Phase 1.

## Repository findings

- The workspace repository is the parent of `BlankPage-Web/`. The web project has no separate Git metadata.
- The current branch and only local ref is `main`, pointing to `[identifier removed]` (Initial commit). The commit has no parents. There are no merges, packed refs, alternate object stores, or other commit objects in the local repository.
- The repository has no configured remotes or locally cached remote branch refs. No external web-project repository or branch could be verified from this checkout.
- Only the root `.gitattributes` and `README.md` are tracked. The checksum-verified index matches HEAD, and both tracked files match their index entries after Git's text normalization.
- All 23 existing non-ignored files under `BlankPage-Web/` were untracked at inspection. This includes the application, API, coefficient data, dependencies, deployment config, and migration documentation. The existing `.agents/skills/franke-development/SKILL.md` is also untracked outside the project. The Phase 0 report is an additional untracked file.

## Integration inventory

| Source branch / location | Relevant changes | Files affected | Integration status |
| --- | --- | --- | --- |
| Workspace `main` | Initial repository metadata and root readme | `.gitattributes`, root `README.md` | Committed. No additional branch history to integrate. |
| Untracked `BlankPage-Web/frontend/` | Current React app shell, tour, tool views, styling and curriculum; Vite and pinned npm dependencies | `src/*.tsx`, `src/*.ts`, `src/styles.css`, `index.html`, package and build configuration | Existing working tree. Preserve as the baseline and checkpoint after Phase 1 approval. |
| Untracked `BlankPage-Web/backend/` and `deploy/` | Python API, scientific code and data, Docker image, Cloudflare routing | `app.py`, `blankpage_shared/`, `varshin_use.csv`, `requirements.txt`, `Dockerfile`, `wrangler.jsonc`, `src/worker.ts` | Existing working tree. Preserve and verify in Phase 1. |
| Untracked `BlankPage-Web/` project support files | Ignore rules, existing documentation and this report | `.gitignore`, `README.md`, `MIGRATION.md`, `INTEGRATION.md` | Include in the checkpoint after reviewing the staging list. |
| Local legacy snapshot `OneDrive/semiconTeacher/teachSemicon1` | Source for account, Frank, Miru, engineering, storage and task behavior. The existing calculator code and data already match the snapshot. | `web_app.py`, `learning_*.py`, `engineer*.py`, `blankpage_shared/`, source tests and data | No Git metadata at this location. Use as a read-only reference after its scope is confirmed. No branch merge or cherry-pick is possible from the snapshot. |
| Neighboring checkouts `teachSimicon`, `avonal-lab`, `teachingSemicon_public`, `desktop-tutorial` | Separate repositories with their own origin configuration | No files selected | No evidence they contain integration branches for this workspace. Excluded pending explicit source identification. |
| Workspace-level `.agents/` | Existing development skill file outside BlankPage-Web | `.agents/skills/franke-development/SKILL.md` | Preserve outside the web application checkpoint. |

## Operations and checks

- Inspected HEAD, loose refs, repository configuration, reflogs, index, object database, root tracking and ignore rules, and the project file inventory. Git CLI was unavailable in the shell. Metadata and index checks were read-only.
- Verified the index checksum and compared the HEAD tree to the index and the two tracked working files. No staged or unstaged tracked differences were found. Enumerated untracked paths using repository ignore rules.
- Compared SHA-256 hashes for `blankpage_shared/__init__.py`, `blankpage_shared/bandgap.py`, and `varshin_use.csv`. All three match the legacy snapshot byte-for-byte.
- No merge, fetch, commit, staging, checkout or checkpoint operation was performed. No conflicts were encountered. Runtime, build, and browser verification belong to Phase 1 and were not performed for this phase.

## Approval gate

Phase 1 requires explicit product-owner approval. The first action is to preserve the 23 existing web-project files with a scoped and verified checkpoint. Then verify the current frontend, Python API, dependencies, imports and successful and rejected analyzer requests. No merge or cherry-pick is indicated by the current repository. If another branch is expected, provide its exact repository and branch before integration.

## Phase 1 — Safe Code Integration & Existing Functionality Verification

**Objective:** Preserve the current BlankPage-Web baseline and verify its existing frontend, Python API, and dependencies before any feature work.

**Source clarification:** The owner has a separate safe backup called `semiconductor copy` and an active working copy called `semiconductor 1`. The Phase 0 findings concern Git tracking in the BlankPage-Web workspace only. The baseline ZIP covers only BlankPage-Web. Directory discovery surfaced `OneDrive/teachsemin_copy` and `OneDrive/semiconTeacher/teachSemicon1` as candidates. Their equivalence to the owner's named folders is unconfirmed. Phase 1 made no changes to either copy and used no original source files for migration.

**Files inspected:** Phase 0 inventory, Git HEAD and main ref, frontend package and lock files, Vite configuration, Worker source, Python requirements and API entry point, and the 24 files included in the baseline.

**Files created or modified:** This report was updated. `artifacts/checkpoints/phase-1-baseline-20261211T125422Z.zip` was created in BlankPage-Web's ignored artifacts directory. The Vite build regenerated the ignored `frontend/dist/` output. Application source and dependency declarations were unchanged.

**Checkpoint:** ZIP member checksums matched all 24 baseline files byte-for-byte. Archive SHA-256 is `8508b70ba7e17f14d89160b7a4dc1b14fa483473d2c8a73b67e8a696022b25d2`.

**Git operations:** Read-only checks. `main` remained at the Phase 0 commit. No merge source was identified, so no staging, commit, merge, or cherry-pick was performed.

| Verification | Actual result |
| --- | --- |
| Installed frontend dependencies | `npm ls --depth=0` passed. |
| Frontend and Worker imports/types | Both TypeScript checks passed. |
| Frontend production build | Vite built successfully, 33 modules transformed. |
| Existing frontend and Python servers | Vite root returned HTTP 200. The Python application imported successfully in the existing runtime. |
| Materials endpoint | HTTP 200, 12 materials on both the Python service and the Vite proxy. |
| Valid prediction | GaAs, Gamma, 300 K returned HTTP 200 and 1.4224821428571428 eV on both paths. |
| Rejected predictions | Negative temperature, NaN, unknown material and unknown valley each returned HTTP 422 with an error body on both paths. |
| Clean backend dependency install | All declared requirements installed in an isolated Python 3.12 environment. |
| Clean backend startup | Blocked by Windows Application Control when loading the scikit-learn 1.10.0 native module `_isfinite`. The already-running environment uses scikit-learn 1.5.2, below the declared 1.6 minimum. Its successful responses do not establish clean startup. |
| Browser smoke test | Interrupted before interaction testing completed. HTTP and build checks are recorded separately. |

**Remaining work and approval:** Confirm the exact active source path before Phase 2 reads it. The clean Windows runtime and browser interaction test remain open. Phase 2 requires explicit approval. No feature inventory or later implementation was started in this phase.

## Phase 1 — Source and Destination Inspection (revised migration specification)

**Objective:** Inspect the owner-confirmed backup as the migration reference, establish the scope of the existing implementation, and check the destination checkpoint before planning or copying code.

**Directories:** Read-only source `[user-home]\OneDrive\teachsemin_copy`. Destination `[user-home]\OneDrive\Documents\GitHub\空白BlankPage\BlankPage-Web`. The separate `semiconductor 1` copy was outside this inspection. The inventory above that references `teachSemicon1` is historical and does not establish equivalence to the confirmed source.

| Functionality | Confirmed source evidence | Current destination and integration status |
| --- | --- | --- |
| Welcome, registration, sign-in, mode routing | `web_app.py` and `blankpage_shared/accounts.py`; form inputs and hashed account JSON | React entry views exist. Accounts and session APIs are not integrated. |
| Frank conversation and semiconductor tools | `learning_ui.py`, `learning_teacher.learning_func`, `learning_llm.ask_llm`; prompt and conversation context to explanation and optional chart artifacts. Shared material lookup, plot and band-gap functions feed the tool registry. | Conversation UI is present. Chat execution, lookup, and private artifact delivery require integration. |
| Learning course and progress | `learning_curriculum.CHAPTERS`, `learning_memory.py`, `learning_teacher.assess_topic`, `learning_files.py`; selected chapter and per-account progress | Course content is rendered in React. Lesson execution, assessment, persistence and unlock rules need APIs. |
| Magazine, knowledge and publication | `blankpage_shared/published_content.py`, `engineering_magazine.py`, `engineering_knowledge.py`, `engineering_contributor.py`; published records, revision and review workflows | Reader structure exists. Publishing, querying, ownership and review are not integrated. |
| Miru and planning | `engineering_mode.py`, `engineer_planning.py`, `engineer_plan_ui.py`, `engineering_executor.execute_task`; user consent, plan inputs, approval and allowlisted execution | Creator views exist. Planning, consent enforcement and execution need backend integration. |
| Project workspace and datasets | `engineer_workspace.py`, `engineering_project_browser.py`, `engineering_projects.create_project`, `engineering_data.upload_dataset/load_dataset`; project directories, restore, imports, inspection and versioning | React directory and dataset views exist. Project and file APIs need integration. |
| Model training and saved prediction | `engineering_models.train_model`, `engineer_data_workflow.py`, `engineer_predictor.predict_dataset`; saved datasets, feature and target selection, trained artifacts, metrics and predicted rows | Models and Prediction screens exist. Scheduling, artifact handling and inference need integration. |
| Varshni prediction | `blankpage_shared.bandgap.predict_bandgap_varshni` and `varshin_use.csv`; formula, valley and temperature to eV | Already integrated at `GET /api/materials` and `GET /api/bandgap`. Prior runtime verification is recorded above. |
| Graphs | `engineer_graphs.py`, `blankpage_shared/material_plot.py`; project dataset, model metrics or predicted rows to a PNG | Graph configuration view exists. Generation, persistence and download need integration. |
| Task control, history and permissions | `engineer_task_control.py`, `engineering_history.py`, `engineering_permissions.py`, `engineering_store.py`; SQLite records, task checkpoints, approvals, execution state and audit | Plan panels and task detail entry exist. Task Tracker and Task Panel need separate real state connections. |
| Private data and recovery services | `engineering_storage.py`, `engineer_memory.py`, `engineering_emergency.py`; private records, durable paths, recovery and optional SMTP | Requires adaptation to the integrated runtime. Preserve authorization and private storage boundaries. |

**Dependencies and conflicts:** The source declares pandas, NumPy, Matplotlib, scikit-learn, XGBoost, Matminer, Google Gen AI, python-dotenv, Streamlit and a setuptools constraint. Excel import uses optional openpyxl. It reads the bundled `materials.csv` and `varshin_use.csv`, can fetch Matminer datasets, and uses JSON, SQLite and local artifacts for account and engineering state. Some service logic shares files with Streamlit renderers. Future migration must extract or isolate those calls and replace Streamlit state at the API boundary. Gemini configuration must remain server-side. The clean Windows runtime blocker from the earlier verification is still open. The confirmed backup's dispatcher and workspace UI differ from the previously inspected candidate, including its inline login/register flow and absence of the candidate's separate Settings/Account routes. Preserve the approved React global controls.

**Files inspected:** Source entry point, README, requirements, Python module and test inventories, key route and service definitions, public bundled dataset metadata, and destination React registry, analyzer client, API routes, Worker route allowlist, and checkpoint.

**Files created, modified, moved or renamed:** Updated this report only. No source files copied or changed. No files moved or renamed. No dependencies added or changed. Git inspection was read-only; no merge, staging, commit or write to either original.

**Checks and results:** The source directory resolved to the owner-confirmed path. The source and destination Varshni coefficient CSV, calculator module and package initializer matched byte-for-byte. The destination checkpoint hash again matched `8508b70ba7e17f14d89160b7a4dc1b14fa483473d2c8a73b67e8a696022b25d2`. No application or source regression tests were run for this inspection. No private databases, uploads, model artifacts or secret files were opened or copied.

**Checkpoint:** `artifacts/checkpoints/phase-1-baseline-20261211T125422Z.zip` in BlankPage-Web.

**Approval:** Stop after this inspection. Phase 2 is the integration architecture and migration plan. Code transfer begins in Phase 3 after approval of that plan.

## Phase 4 — Page and feature integration

**Acceptance status: normal analyzer and API Management workflows passed browser verification in Phase 5.** Browser recovery from a failed material request passed in Phase 9 using an isolated 503 → 200 test. The earlier interrupted test is retained below for traceability.

Scope follows the approved Phase 0–10 route in `MIGRATION-BLUEPRINT.md`. This phase connects the current React pages to the available application endpoints. Python service migration remains in the backend phase.

| Page or feature | Available integration or dependency |
| --- | --- |
| Predictions → Band Gap Analyzer | Uses the existing `GET /api/materials` and `GET /api/bandgap` through one validated frontend client. Material loading begins on entry. A failed initial load can be retried. Successful inputs and results remain mounted across navigation. |
| API Management | Uses the same validated material request and reports the actual available count. Provider configuration requires server-side provider services. |
| Sign In, Register, Account | Require authenticated sessions and account APIs. |
| Frank, Learning, Miru, Magazine | Require chat and provider services, course progress and assessment, and published-content endpoints. |
| Database, Dataset, Models, saved-model Predictions, Graphs | Require project and resource APIs, dataset and training workers, model loading, and artifact delivery. |
| Task Panel, Task Tracker, Administration | Require persisted task state and authorized management services. |

**Verification:** TypeScript passed. The shared client, through the live Vite proxy, loaded 12 materials and calculated GaAs at 300 K, Gamma valley, at 1.4224821428571428 eV. It preserved the backend's HTTP 422 validation message for negative temperature. Simulated responses verified malformed and empty material lists, malformed prediction results, non-JSON upstream errors, and failed network connections. Chrome interaction verification was interrupted by input in the browser window.

**Files:** Added `frontend/src/analyzerApi.ts`. Updated `frontend/src/main.tsx`, `frontend/src/PlatformViews.tsx`, and this report. No dependency or Git writes, no file moves, and no changes to the Python backend, Cloudflare Worker, or either original project.

## Phase 5 — 交互关系实施 (Interaction Relationship Implementation)

**Acceptance status:** The two deferred browser interactions passed in later phases. Task Details Back (NAV-05-6) passed in Phase 7. Material-load failure → Retry (NAV-05-8) passed in Phase 9.

**Objective:** Implement and verify in-scope relationships between existing frontend views, including return destinations, confirmation cancellation, browser history and Phase 4’s pending normal-flow browser checks.

| ID | Source and control | Expected action and destination | Dependency | Actual status |
| --- | --- | --- | --- | --- |
| NAV-05-1 | Main shell, browser Back/Forward and registered screen hash | Restore the recognized view and Frank/Miru context without adding a duplicate history entry for an in-app return | Browser History API | Browser tested on Predictions → Analyzer → Back → Forward |
| NAV-05-2 | Predictions, Use the Varshni equation; analyzer, Back to Predictions | Open the existing analyzer and return to Predictions; previously calculated result remains available on Forward | Existing analyzer endpoints | Browser passed, GaAs displayed as 1.4225 eV |
| NAV-05-3 | Global API Management and Check connection | Confirm real materials response and report available count | Existing materials endpoint | Browser passed, 12 materials |
| NAV-05-4 | API Management / Settings / Administration | Administration returns to Settings; leaving preferences restores the original work view and mode | Client navigation | Browser passed; returned to analyzer and retained result in Miru |
| NAV-05-5 | Mode Changer → Creator Mode → Cancel | Return to Mode Changer without switching environments | Client navigation | Browser passed |
| NAV-05-6 | Miru Task Panel and Task Tracker; Task Details Back | Separate task panel and detail destinations; return to the invoking view | Navigation only; live task state requires the task service | Opened Task Panel and Task Details in Chrome. The detail Back control was outside the captured viewport, so its click remains unverified |
| NAV-05-7 | Registration Terms, shared Magazine, Project Datasets, model review and project creation | Restore proper form or source context; provide explicit returns from child views | Client navigation; submission and content services remain pending | Implemented; full interaction regression remains pending |
| NAV-05-8 | Failed analyzer catalog request → Retry | Reload against the real analyzer API and recover the form | Analyzer and browser failure simulation | Client failure handling tested in Phase 4; browser retry remains pending |

**Files inspected and changed:** Inspected the screen registry, navigation shell, account and chat views, engineering views, analyzer client, and prior integration report. Added `frontend/src/navigation.ts`. Modified `frontend/src/main.tsx`, `frontend/src/PlatformScreen.tsx`, `frontend/src/EngineeringViews.tsx`, and this report. TypeScript passed. No dependency changes, Git writes, file moves, source-copy changes, or backend changes.

**Next approval:** Phase 6 — backend integration. Task service connection, browser-negative analyzer tests, complete control verification, and responsive checks remain on the existing roadmap.

## Phase 6 — 后端集成 (Backend Integration)

**Objective and checkpoint:** Extend the existing Starlette application with selected original services while preserving the calculator and the approved frontend. The new pre-edit ZIP in `artifacts/checkpoints/phase-6-baseline-20261211T135417Z.zip` was verified byte-for-byte against 27 baseline files.

**Inspected:** Confirmed read-only source `OneDrive/teachsemin_copy`, its accounts, learning, project, SQLite, dataset, publication, graph, model and task modules, and the destination Starlette entry, Dockerfile, dependencies, and Worker. No source runtime database, stored model, credential, or private upload was read or migrated.

**Reused:** Migrated twelve allowlisted original files: shared `accounts.py` and `published_content.py`; `learning_curriculum.py`, `learning_memory.py`; `engineering_store.py`, `engineering_storage.py`, `engineering_projects.py`, `engineering_permissions.py`, `engineering_data.py`, `engineering_contributor.py`, `engineering_history.py`; and public `materials.csv`. Extracted the original dataset plot renderer into `dataset_charts.py`. The three engineering storage modules use the new dedicated BlankPage data root.

**New or modified web files:** Added `backend/api/{__init__,common,session,projects,learning}.py`, `backend/runtime_paths.py`, and `backend/.dockerignore`. Extended `backend/app.py`, `backend/Dockerfile`, `backend/requirements.txt`, `deploy/src/worker.ts`, `README.md`, and this report. In `backend/blankpage_shared/bandgap.py`, moved estimator imports into the existing model comparison function. The public prediction formula and response contract are unchanged. Git was read only; neither original directory was changed.

| Integration | Actual test result |
| --- | --- |
| Clean runtime and existing calculator | Installed and started Uvicorn in the isolated Python 3.12 environment. GaAs at 300 K returned 1.4224821428571428 eV, and a negative temperature returned 422. |
| Accounts and projects | HTTP tests with two synthetic accounts verified registration, duplicate rejection, session read/logout/login, cross-origin write rejection, project creation/open, unauthenticated 401, and cross-account 404. |
| Datasets and graphs | Verified CSV upload, inspection, preview, invalid format and bad axes. Imported bundled materials and generated Scatter, Line, and Bar PNGs. Verified owner download, no-store, valid PNG signature, and cross-account rejection. |
| Learning, publication and task records | Six chapters, per-account progress, chapter lock, public empty publication state, and seeded owned task list/detail were verified. No application task was launched. |
| Worker | TypeScript and simulated upstream forwarding passed for method allowlists, request body, Origin, Cookie and Set-Cookie. Docker and hosted Cloudflare deployment were not run. |

**Pending:** Model training, saved-model inference, advanced preprocessing routes, Frank/Miru model calls, assessment, publication administration, task execution controls, and graph sources from model runs and prediction results still need integration. Current Windows Application Control previously blocked a scikit-learn native module in the clean environment; lazy imports unblock startup and Varshni, with training still unverified there. The new form-backed endpoints were not connected in Phase 6. At the end of Phase 6, Phase 5's failed-load Retry and Task Details Back checks were pending.

## Phase 7 — Task Tracker and Task Panel Integration

- **Objective:** Connect the two Miru task surfaces to the authenticated Phase 6 read APIs. The compact tracker shows an executing task first, then queued or approval-waiting work, using one list shared with Task Panel. The panel filters active, completed and incomplete records. Each task detail opens by its persisted ID and shows its exact state, approval and timestamps.
- **Inspected:** Task API routes and task state definitions, existing Miru navigation and history, Planning and Task Details surfaces, sidebar styling, and Worker path allowlist.
- **Files:** Added `frontend/src/taskApi.ts` and `frontend/src/TaskViews.tsx`. Updated `frontend/src/main.tsx`, `navigation.ts`, `PlatformScreen.tsx`, `EngineeringViews.tsx`, `styles.css`, `deploy/src/worker.ts`, and this report. The existing backend task ID generator emits URL-safe mixed-case strings. Chrome exposed a detail-link mismatch, which was fixed in both the frontend route and Worker before re-testing. No dependencies changed and there were no Git writes or original-project changes.
- **Passed:** TypeScript, Vite production build, Worker type check and simulated mixed-case task path. With an isolated authenticated session, the API listed four owned tasks, excluded a second account's record, and returned matching details. Chrome verified the Completed filter, selecting a task, Task Tracker → running task details, details Back → Task Panel, and restoring the task ID with browser Forward. After a fixture changed from Running to Completed, the tracker polled and selected the queued task. Refresh on details showed Completed. The normal local application returned HTTP 401 and displayed a sign-in message for anonymous task access. The temporary fixture server was stopped.
- **Open limits:** The main frontend Sign In form is still unconnected. Browser verification used a test-only authenticated session against a temporary instance and no fixture data was added to the normal application. Actual task creation and worker controls, progress percentages, and hosted Cloudflare validation are pending. Plan links retain the existing screens. Phase 5's Task Details Back check is now verified; the analyzer failed-load Retry check remains open.
- **Approval gate:** Stop after Phase 7 for explicit approval of Phase 8 — responsive UI and UX verification.

## Phase 8 — 响应式与体验验证 (Responsive UI and UX Verification)

**Objective:** Check real Chrome layouts across desktop, narrow desktop, tablet, phone, and short landscape viewports. Limit edits to observed layout and usability issues.

| Chrome configuration | Observed result |
| --- | --- |
| Desktop window | Frank course kept its left rail, independent transcript scroll region, and bottom composer. The header brand had been centered within the slogan block by the global button width; the CSS now aligns it to the start. |
| 1024 × 700 emulation | Miru Task Panel kept the desktop rail, bottom tracker and upper-right global controls. The unsigned-in state was visible and the panel filter remained reachable. |
| 768 × 800 emulation | Analyzer form and result fit beside the Miru rail, with the global controls wrapping inside the header. |
| 390 × 844 emulation | Analyzer form and result stacked. Chrome calculated and displayed 1.4225 eV. The menu toggle stayed visible while scrolling the opened navigation. Selecting Task Panel collapsed the menu and opened the correct page. |
| 640 × 320 emulation | Reproduced clipping of the composer and near-zero transcript height. The short-height layout now scrolls the course and composer together. Verified in Chrome that the full input, Send control and explanatory message were reachable by scrolling. |

**Files inspected:** Frontend viewport metadata, shell and conversation CSS, analyzer and task panel views, and existing local routes. **Files modified:** `frontend/src/styles.css` and this report. Layout fixes cover the short-height scroll fallback, available composer height, mobile navigation toggle, preview selector width and brand alignment.

**Other tests:** TypeScript passed. The live Vite proxy returned the prior GaAs value of 1.4224821428571428 eV at 300 K, verified with numerical tolerance. Browser checks used Chrome emulation; physical devices and other browsers were not tested. Phase 5's analyzer failed-load Retry check remains pending because the DevTools network simulation was interrupted before the failure could be exercised.

**Operations and gate:** No Git writes, dependency edits, backend changes or original-source changes. Stop at Phase 8 for explicit approval of Phase 9 — complete interaction relationship audit.

## Phase 9 — 完整交互关系审计 (Complete Interaction Relationship Audit)

Audited the active screen registry, navigation/history, JSX controls, disabled actions, API clients and Starlette/Worker routes. [The interaction matrix](../Integration-and-UI-11/INTERACTION-AUDIT.md) records intended destinations, dependencies, observed evidence and remaining checks. Chrome opened all 36 presentation entries in order. The previously deferred material-load failure → Retry check passed in a temporary instance: 503, user retry, real material list 200, and GaAs 1.4225 eV. The test instance was stopped. TypeScript and production build passed. Only the audit and this report changed. No application source, dependencies, Git state or original directories were modified. Stop before Phase 10.

## Phase 10 — 最终浏览器测试与构建报告

[Final build report](../Integration-and-UI-11/FINAL-BUILD-REPORT.md) records the rebuilt production bundle, Worker type check, isolated Python and API results, observed Chrome flows, and release blockers. Task Panel's task-title selection and return were re-tested successfully with the corrected task identifier. Full product acceptance and hosted deployment remain open. No backend, frontend application source, dependency, Git state or original directory was changed during this phase.
