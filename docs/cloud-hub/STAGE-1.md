# Google Drive Cloud Hub — Stage 1 audit and implementation plan

Status — proposed. No file moves, data migration, cloud access or deployment
are authorized by this plan. The [earlier proposal](README.md) is historical.
The [V0 policy](../policy/v0/README.md) and [role boundaries](../../AGENT-GOVERNANCE.md)
remain in force until separately revised.

## Repository ownership

Keep the existing application root. Only the memories package below is proposed.
This is a module map, not a list of everything that belongs in Git.

```text
repository/
  BlankPage-Web/
    frontend/               React, Vite, UI assets and component tests
    backend/                Starlette, authentication, storage and provider adapters
      memories/             proposed independent Python package
        README.md           module contract and access rules
        frank/              Frank schemas, service and memory-specific tests
    deploy/                 Worker and release checks
  diary/                    engineering reports and historical evidence
  docs/                     architecture, policies and implementation plans
    cloud-hub/
  render.yaml
```

Komori owns frontend implementation within the approved role boundary. Frank
owns learning behavior. Authorized backend maintainers own storage and access
enforcement. Neither role nor repository access grants access to user data.
The dedicated package belongs inside the existing Python import root. Keep its
interface independent of chat, Diary and the Drive client. Backend code supplies
an owner-scoped storage interface. Reserve a separate sibling package and access
policy for future Miru memory. Do not create or grant it access in V0.
Never store memory contents, OAuth grants or runtime data in the repository.

## Dependencies that constrain relocation

- [Render](../../render.yaml) builds BlankPage-Web/frontend and publishes its
  dist directory. [Release validation](../../BlankPage-Web/deploy/check_release.py)
  checks those paths and the policy build filter. The SPA fallback alone does
  not provide an OAuth callback.
- [PolicyReader](../../BlankPage-Web/frontend/src/PolicyReader.tsx) imports
  eight shared Markdown documents by relative path. The frontend package and
  Start-Local.cmd also resolve the sibling deploy directory. Vite proxies /api
  to local port 8000 in development only.
- Initialize-Backend.ps1 resolves backend beside the script. The Stage 3 runner
  resolves BlankPage-Web/backend from the repository root. api/chat.py finds
  .agents/skills by parent depth. api/learning.py imports learning_memory
  directly. Keep the existing SQLite course progress API and single-turn chat.
- The [backend Dockerfile](../../BlankPage-Web/backend/Dockerfile) copies
  selected Python paths only. Check packaging before importing a new package
  in any container target. Keep Windows as the protected runtime.
- [Worker routing](../../BlankPage-Web/deploy/src/worker.ts) allowlists routes
  and rejects upstream redirects. Design a dedicated callback and sanitized
  completion response before enabling OAuth. Preserve Gateway, session and
  Origin checks. Never send OAuth codes to ordinary logs.

## Private Drive layout per connected user

```text
BlankPage Cloud Hub/
  memories/
    frank/<topic-id>/
  diary/<date>/
  original-materials/<project-id>/
  important-uploads/<project-id>/
    original/
    processed/
  temporary/<project-id>/<object-id>/
```

Use a private app-created root per verified BlankPage user and Google account
binding. Folder names are labels only. Store verified root, parent and object
IDs server-side. Reject cross-user binding reuse, shortcuts, unexpected sharing,
unverified parents or moved objects until reconciled. No public links. A user's
own Drive actions remain outside application control.

| Area | Allowed operations | Lifecycle |
|---|---|---|
| memories/frank | Owner can inspect, correct or revoke. Only the authorized Frank service can retrieve or update approved topic data. | No raw conversations by default. Persistent writes blocked until consent and retention policy are approved. No Miru access. |
| diary | Backend appends minimal activity and cleanup outcomes. Owner reads their own events. | No memory text, prompts, credentials or file contents. Apply the approved log retention policy. |
| original-materials | Owner-directed upload and retrieval through verified project membership and ownership. | Never auto-trash or auto-delete. |
| important-uploads | Owner explicitly designates uploads. Preserve original and processed versions and existing local DPAPI protection. | Never auto-trash or auto-delete. |
| temporary | Owner-scoped working copies and generated results only. | Proposed eligibility after 240 hours from creation. Require a fresh authorization and protection check before Trash. |

History Timer is a backend responsibility, not a sixth Drive folder. Reuse
retention_review.py and review_diary.py for review evidence. Keep scheduling,
object versions and task state in local SQLite. Publish only sanitized outcomes
to the user's Drive diary. Keep the engineering diary completely separate.
No repository mirroring, recursive uploads, credential files or source trees.

## Data flow and release gates

1. Validate Gateway, session, Origin where required, owner and project. Resolve
   an internal object ID to the user's binding. Never accept a client Drive ID
   as authority. Repeat authorization for reads, writes, restore and removal.
2. Preserve local persistence. Ordinary uploads currently lack the important
   archive's original-byte guarantee. Classify before processing and preserve
   designated originals. Queue only explicitly eligible objects. Verify cloud
   size, checksum and version before reporting success. Keep failed jobs pending.
3. Authorize with a backend OAuth web client, one-time session-bound state,
   exact callback URI, offline access and drive.file scope. Protect refresh
   tokens per user with Windows DPAPI outside Git and Drive. Stop on revocation.
4. Recheck temporary age, references, classification, digest, binding and
   revocable permission immediately before trashing a single registered object.
   Never trash a parent folder, permanently delete or empty Trash automatically.
   Record local and cloud outcomes separately. Restore only after owner checks.

| ID | Responsibility and acceptance criteria |
|---|---|
| CH-01 | Owner resolves the current fixed ten-day preview cycle versus a minimum 240-hour object lifetime, Frank persistence consent, cloud recovery encryption and account binding. Until then, preview only and no persistent Frank writes. |
| CH-02 | Owner verifies an existing suitable Google project, Drive API, consent audience, test users, web client, callback and quota. External Testing refresh grants can expire before day ten. Do not repeat Gemini setup. |
| CH-03 | Codex adds the independent package and mocked storage boundary behind a disabled feature flag. Existing Python imports, startup paths, frontend build, policy reader and release checks still pass. |
| CH-04–05 | Codex implements authorization and private folder registration after approval. Two synthetic users cannot access each other's objects. Reconnect creates no duplicate folders. |
| CH-06–07 | Verify byte-preserving upload, download, interruption recovery and protection for both retained classes. No bulk migration or automatic local removal. |
| CH-08–09 | Test synthetic clocks, offline catch-up, revoked grants, duplicate jobs, protection changes and sanitized Diary output. No disposal on uncertain evidence. |
| CH-10 | Verify owner-approved Frank memory across sessions, correction and revocation. Deny Miru and unrelated services. Keep course progress independent. |
| CH-11–13 | Test Trash and restoration with mocks, then separately authorized synthetic accounts. Require isolation, recovery and routing review before release. |

## Optional later repository migration

If literal root-level frontend, backend and memories directories are required,
first inventory all path consumers and establish baseline tests in a separate
worktree. Package memories with explicit imports before relocating it. Move one
module per reviewed change, updating its callers, build context, deployment
paths, checks and documentation together. Verify clean builds, both policy
languages, backend imports, offline bootstrap, role discovery and mocked
isolation before proceeding. Revert the isolated change on regression.
Keep runtime roots and Drive IDs fixed. Existing reports stay at their source
paths with archive links. No physical relocation is required for Cloud Hub.

Google references cover [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth),
[OAuth grant lifetime](https://developers.google.com/identity/protocols/oauth2)
and [Trash recovery](https://developers.google.com/workspace/drive/api/guides/delete).
