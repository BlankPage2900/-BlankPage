> Historical snapshot of `BlankPage-Web/deploy/RELEASE-CANDIDATE.md` · Record date Unknown

# BlankPage release candidate

This document covers the normal production build. The review, sandbox and D1 pilot
are separate and cannot establish production availability. Use the
[operations guide](../Deployment/V0-DEPLOYMENT.md) for rollout and recovery.

## Scope and evidence

The local branch and remote HEAD both pointed to
`[identifier removed]` at the start of this pass.
That SHA predates the changes below. No authenticated Render deployment record
was available. Do not infer the live revision from Git HEAD.
A Render production build with RENDER_GIT_COMMIT now writes a blankpage-revision
meta tag containing only a validated full SHA. Compare the tag in the **served**
HTML against the deployment record and release commit after rollout. Local builds
without this variable are intentionally unstamped.

## User feature inventory

Paths below are relative to /api. VERIFIED means local test coverage, including
simulated network or provider boundaries where specified.

| Screens | UI | API and implementation | Status and limits |
|---|---|---|---|
| welcome, sign-in, account | PlatformScreen, session | session GET/POST/DELETE, api/session.py | VERIFIED. Account profile and sign-out. |
| register, terms | AccountEntry, PolicyReader | accounts refused by Worker and backend | VERIFIED closed. Eight bilingual policy source documents. No acceptance receipts. |
| conversation, miru-chat | Frank, MiruChat, PilotComposer | chat, chat/permission, api/chat.py | PARTIALLY IMPLEMENTED. Confirmed text, last 20 turns per screen in the signed-in React workspace. Provider simulated. No file transfer or durable history. |
| six course-* screens | Frank, Course | learning/curriculum, progress, chapter, understood, api/learning.py | VERIFIED. Explicit chapter selection and one-topic progress with prerequisite checks. |
| magazine | Magazine | magazine, published_content.py | IMPLEMENTED. Published articles and approved facts only. No publication editing. |
| miru-intro, mode, settings | PlatformScreen, main | Local mode, navigation and language state | VERIFIED. |
| workspace, create-project, workspace-history | ProjectViews, Bookmark | projects, projects/:id/open and view, api/projects.py | VERIFIED. Explicit saved screen and dataset. No automatic recovery of unsaved edits. |
| dataset, project-files, My Files | DatasetWorkspace | projects/:id/datasets, import-materials, important, restore-working, markdown | VERIFIED. Project datasets only. XLSX needs openpyxl. Markdown capped at 100,000 cells, 16,000 characters per cell and 4 million generated characters. |
| planning, plan-review, plan-status | ProjectOperations | projects/:id/plans, api/workflows.py, engineering_history.py | PARTIALLY IMPLEMENTED. One reviewed action per task. Miru text can suggest notes. Only explicit structured settings execute. Copy to revise, pause review, reject or request and confirm cancellation before execution. |
| models, training-review | ProjectOperations | plans, engineering_model_runs | VERIFIED. Linear least squares with deterministic 70/30 split and validation MAE. Saves numeric coefficients, no executable serialization. |
| bandgap-model | ProjectOperations | plans, blankpage_shared/bandgap.py | BLOCKED BY EXTERNAL DEPENDENCY on the reviewed Windows host. Requires loadable scikit-learn and numeric features plus expt_gap. |
| prediction | ProjectOperations | plans, saved model scoped by project and owner | VERIFIED. Batch validation, predictions in original row order, first ten displayed, CSV download. |
| analyzer | BandGapAnalyzer | materials, bandgap, app.py | VERIFIED. Varshni calculations are independent of model training. |
| graphs | GraphWorkspace | projects/:id/graphs GET/POST and graphs/:graph, api/projects.py | VERIFIED. Last 100 project PNGs by modification time, authorized reopen and download. |
| task-panel, task-details | TaskViews | tasks, tasks/:id, engineering_history.py | VERIFIED. Read and filter owner tasks. Review actions in project planning. |
| api-management | ApiManagement, Provider | materials and chat/permission | VERIFIED locally with provider fixtures. No keys entered or returned. |
| administration | No production launcher | No public admin API | NOT IMPLEMENTED for public users. Keep restricted. |

## Operational boundaries

- Run a single protected Uvicorn process. One project action runs at a time in
  process. Prediction and linear training accept at most 20,000 rows and 16
  numeric features. Comparison is capped at 2,000 rows. A failed comparison
  import requires an approved compatible runtime and process restart.
- New plans are bound to the source dataset version. Cleaning creates a **new
  ordinary unencrypted working copy**, even for an encrypted source. Keep the
  data directory private. Prediction results and task notes persist in SQLite.
  Only the latest 100 plans are shown. Do not include confidential instructions
  in a title submitted to Miru. No automated execution of generated text.
- Pause and cancellation apply during review only. There is no background job
  scheduler, in-flight estimator cancellation or automatic crash replay. After
  an interrupted request inspect task state and artifacts before resubmitting.
- Chat is off unless the backend operator enables BLANKPAGE_ENABLE_CHAT=1,
  configures GEMINI_API_KEY_MAIN and provisions the tracked Frank and Miru
  role files under .agents/skills on the Windows host. Keep secrets outside
  the checkout. Use API Management to opt in or revoke. Each provider call
  requires explicit confirmation. Calls are single-turn and can incur charges.
  Set a provider budget and rate limits before enabling chat. The D1 pilot's
  quota is independent and does not cover production.
- Do not promote review or sandbox builds. Production preview URLs cannot
  open a signed-in workspace. Account creation remains closed pending policy
  publication and separate authorization.

## Acceptance checklist after explicit infrastructure authorization

- [ ] Review Git diff, untracked sources, dependency lock and policy documents.
      Keep runtime data, ignored artifacts and credentials out of the release.
- [ ] Run the operations guide's local checks. Test the exact release commit
      from a clean checkout before switching traffic.
- [ ] Record the old Render and Worker versions, bindings and route configuration.
      Stage protected ingress, deny unmatched paths, and confirm direct requests
      cannot reach application data. Check private storage permissions and backups.
- [ ] Verify Render's deployed commit and blankpage-revision tag. Confirm SPA
      refresh, fonts and static assets, and API JSON errors for invalid paths.
- [ ] Confirm HTTPS and Secure/HttpOnly cookies, login, reload, logout, expired
      sessions, cross-tab sign-out, wrong origins and separate synthetic owners.
- [ ] Create and reopen a project, resume a view, import CSV/TSV/JSON, test
      limits, Markdown, encrypted archive restore and refusal to overwrite.
- [ ] Review a cleaning task, reject another, test stale approvals and isolation.
      Fit a model, verify prediction order and CSV, compare on an approved host,
      open and download prior PNGs. Check mobile layouts and keyboard traversal.
- [ ] Advance learning, check publication filtering. Test provider consent,
      revocation, errors and real replies only with authorized credentials and budget.
- [ ] Inspect cache headers on both edge paths. Exercise private resource denials
      with a second browser profile, large uploads, rate limits, service outages,
      connector restart, Windows restart, backup restore and rollback.
- [ ] Record failures and withhold public access until the owner approves release.

## Review and publication commands

Run from the repository root only after Git publication is approved. A push
may trigger connected production builds. Check automatic deployment settings
first. Use GitHub Desktop's bundled executable if git is absent from PATH.

```powershell
$git = (Get-Command git.exe -ErrorAction SilentlyContinue).Source
if (!$git) {
  $git = (Get-ChildItem "$env:LOCALAPPDATA/GitHubDesktop/app-*/resources/app/git/cmd/git.exe" |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
}
if (!$git) { throw "Git executable missing" }
& $git status -sb
& $git diff --check
& $git ls-remote origin refs/heads/main
$paths = @(
  'README.md','backend/app.py','backend/blankpage_shared/bandgap.py',
  'backend/api/chat.py','backend/api/learning.py','backend/api/projects.py','backend/api/workflows.py',
  'deploy/RELEASE-CANDIDATE.md','deploy/V0-DEPLOYMENT.md','deploy/check_release.py',
  'deploy/gateway-browser.mjs','deploy/gateway.test.mjs','deploy/src/worker.ts','deploy/test_gateway.py',
  'frontend/vite.config.ts','frontend/tests/session-local.cjs',
  'frontend/src/DatasetWorkspace.tsx','frontend/src/GraphWorkspace.tsx',
  'frontend/src/PilotComposer.tsx','frontend/src/PlatformScreen.tsx','frontend/src/PlatformViews.tsx',
  'frontend/src/ProjectOperations.tsx','frontend/src/ProjectViews.tsx','frontend/src/ReleaseViews.tsx',
  'frontend/src/language.tsx','frontend/src/main.tsx','frontend/src/styles.css'
) | ForEach-Object { "BlankPage-Web/$_" }
& $git add -- $paths
& $git diff --cached --check
& $git diff --cached --stat
& $git diff --cached
```

Stop if the branch or base changed, any check failed, or the staged diff
contains unrelated work. Review the five new files as well as existing edits.
With publication and the staged diff approved, on main run the following.

```powershell
& $git commit -m "Connect reviewed engineering workflows, learning, publications and consent-based chat"
if ($LASTEXITCODE) { throw "Commit failed" }
& $git rev-parse HEAD
& $git push origin main
```

Use the normal reviewed branch and pull request process if main is protected.
Never force-push. Render must use the merged SHA. In the existing Static Site
verify branch main, blank root directory, build command and publish path
against render.yaml. Check the SPA rewrite and absence of API rewrites.
If a deployment has not started, use Manual Deploy for the reviewed commit.
Verify the dashboard SHA and served meta tag before routing user traffic.
Publishing Git does not independently update a Windows process or Worker.
