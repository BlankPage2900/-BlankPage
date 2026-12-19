> Historical snapshot of `BlankPage-Web/MIGRATION.md` · Record date Unknown

# BlankPage frontend migration inventory

Source is the local `teachSemicon1` snapshot. The Git revision is unverified. The supplied Figma desktop frame contains only a white canvas and an invisible text layer. The layout reference is the original navigation and workflow structure, with the project's existing React black-and-white styling.

The legacy layout uses a platform header and tool sidebar, centered entry forms, a chat transcript and composer, a project directory and tab strip, and conditional review and result panels. Route discovery follows the dispatcher in `web_app.py` through the learning and engineering renderers. Review, execution, and results that depend on existing data are listed separately below.

| Original location | Interface and interactions | Legacy source / dependency | Before migration |
| --- | --- | --- | --- |
| Public entry | Welcome, Login, Register and transitions between them | `web_app.py`, `blankpage_shared/accounts.py` | Not Started |
| Register | Password confirmation, agreement checkbox, Terms & Conditions dialog | `web_app.py`; terms copy is a stub in the source | Not Started |
| Global | Brand header, sidebar collapse/expand, active mode, Settings and Account access | `web_app.py`, `blank_page_ui.py`, legacy CSS | In Progress |
| Preferences → Settings | Workspace shortcuts to Frank, Miru and Account, Back | `render_preferences`, session routing | Implemented |
| Preferences → Account | Profile username, optional GitHub link, logout and Back | `render_preferences`, authenticated session | Not Started |
| Global → Mode Changer | Frank modes, Creator confirmation and return | `confirm_creator_mode`, `render_frank_navigation` | Implemented |
| Frank → Conversation | New/recent conversations, transcript, input, graph output | `learning_ui.py`, `learning_teacher.py`, `learning_llm.py`, `learning_files.py`, Gemini | In Progress |
| Frank → Learning | Course sidebar, prologue and five unlockable chapters, lesson transcript, retry, assessment, saved positions | `learning_curriculum.py`, `learning_memory.py`, `learning_teacher.py`, SQLite, Gemini | In Progress |
| Frank → Fun Fact Magazine | Published articles and fact blocks, Back to Frank | `blankpage_shared/published_content.py`, SQLite | Not Started |
| Creator → Miru | Introduction, Get started, Chat/Task planning, explicit Gemini consent, transcript | `engineering_mode.py`, Gemini | In Progress |
| Miru → Task planning | Project, optional dataset/model, prompt, draft/review/discard/approve, approved plans and retry | `engineer_plan_ui.py`, `engineer_planning.py`, Gemini, persisted projects and jobs | Not Started |
| Plan status | Current plan, dependency and step status, artifacts, pause/resume, cancel confirmation, revision consent/draft/review | `engineer_plan_ui.py`, `engineer_task_control.py`, `engineering_executor.py`, SQLite | Not Started |
| Creator → Workspace | Project directory, selected-project details, create, open, switch, close, recent workspace history and restore decision | `engineer_workspace.py`, `engineering_project_browser.py`, `engineering_projects.py`, SQLite | Not Started |
| Active Workspace | Open/select/close tool tabs, task tracker and task details | `engineer_workspace.py`, `engineer_plan_ui.py`, `engineering_history.py` | Not Started |
| Workspace → Dataset / Project datasets | Select, upload CSV/TSV/JSON/XLSX or import platform materials, inspect rows/columns/quality, create deduplicated version | `engineer_files.py`, `engineering_workspace_tools.py`, `engineering_data.py`, permissions, pandas | Not Started |
| Workspace → Models | Dataset, target, features, estimators and optional parameters; review, confirm, run, metrics, history | `engineer_data_workflow.py`, `engineering_models.py`, scikit-learn/XGBoost | Not Started |
| Models → Band-gap model run | Review request and parameters, cancellation and confirmation, validation results | `engineering_models.py`, Matminer, scikit-learn, task workers | Not Started |
| Workspace → Prediction | Saved model + dataset, predictions and metrics; alternate Varshni controls | `engineer_data_workflow.py`, `engineer_predictor.py`, stored models | In Progress |
| Prediction → Varshni / standalone web analyzer | Material, valley, temperature, predicted eV | `blankpage_shared/bandgap.py`, bundled coefficients | Functionally Verified |
| Workspace → Graphs | Dataset/model/prediction source, axes, scatter/line/bar, saved graph/PNG download | `engineer_graphs.py`, Matplotlib, project artifacts | Not Started |

Legacy Python also contains publication review, contributor, knowledge, permission, emergency recovery and storage services. Keep these distinct from routes exposed by the inspected dispatcher. App dependencies include pandas, NumPy, Matplotlib, scikit-learn, XGBoost, Matminer, Google Gen AI, python-dotenv and Streamlit. The original makes account, course, project, task and artifact operations directly in-process. The current web API is limited to the two public Varshni endpoints.

## Browser and functionality audit

Chrome opened all 33 entries in order through the live tour. This establishes screen reachability and rendered headings. It does not establish visual fidelity, responsive layout at every width, or workflow behavior. The desktop analyzer and tour toolbar were inspected in a Chrome screenshot. The linked Figma frame provides no visible page-level target.

| Tour entries | Frontend status | Service or verification status |
| --- | --- | --- |
| 1 Welcome | Implemented | Entry navigation rendered. |
| 2 Sign In; 3 Register | Implemented | Blocked — account and session API. |
| 4 Terms & Conditions | Implemented | Blocked — original terms text is unpublished. Uses a navigable panel in React. |
| 5 Frank Conversation | In Progress | Blocked — replying, conversation archive, and generated graphs. The local composer is available. |
| 6 Prologue; 7 History; 8 Transistors; 9 Digital; 10 Memory; 11 Applications | Implemented | Original curriculum migrated. Blocked — lessons, assessment, unlock state and saved progress. Locked chapters are directly inspectable in the tour. |
| 12 Fun Fact Magazine | In Progress | Blocked — published article and fact records. |
| 13 Miru introduction; 14 Miru Chat | In Progress | Introduction, consent and composer are present. Blocked — Gemini-backed chat and transcripts. |
| 15 Task Planning; 16 Plan Review; 17 Plan Status and Controls | In Progress | Blocked — project inputs, generated plans, dependent steps, approval, task lifecycle, retries, revision and artifact downloads. |
| 18 Project Directory; 19 Start a New Project; 20 Workspace History and Restore | In Progress | Blocked — saved project rows, create/open/close/switch/reopen and restore. |
| 21 Dataset; 22 Project Datasets | In Progress | Blocked — upload/import, table preview, column metrics and deduplicated versions. Local file selection is available. |
| 23 Models; 24 Training Review and Results; 25 Band-gap Model Run | In Progress | Blocked — estimator-specific controls, training confirmation and cancellation, jobs and metrics. |
| 26 Prediction | In Progress | Blocked — predictions against stored models. Links to the working Varshni predictor. |
| 27 Band Gap Analyzer | Visually Verified | Functionally Verified at the API boundary. Desktop layout inspected. |
| 28 Graphs | In Progress | Blocked — data sources, axis columns, rendered charts and PNG downloads. Source and chart type can be selected locally. |
| 29 Task Details | In Progress | Blocked — task records and related execution controls. |
| 30 Settings; 31 Account / Profile | In Progress | Workspace shortcuts and navigation are present. Blocked — authenticated profile and sign-out. |
| 32 Mode Changer; 33 Enable Creator Mode? | Implemented | React mode selection and confirmation panels; interactive regression remains to be checked. |

The preview is available locally at `/?preview=1`. It includes Previous and Next, arrow keys, Play and Pause, a screen counter and a grouped screen picker. A full desktop and narrow-width screenshot comparison, console audit, and service-backed interaction tests remain pending.
