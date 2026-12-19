# CH-04 — Google Drive connector architecture and implementation plan

**Planning complete. Implementation has not started.** This document authorizes
no account access, policy change, migration, cleanup, resource creation or deployment.

Use the [CH-00 tracker](CH-00.md), [Stage 1 audit](STAGE-1.md),
[CH-01 specification](CH-01.md), [pending decisions](CH-01-decisions.md),
[OAuth readiness review](CH-02.md) and [foundation report](CH-03.md).
The [current V0 policy](../policy/v0/README.md) still governs operation.
Stages A–G below are connector milestones. They do not grant approval for the
later Cloud Hub tasks described in Stage 1.

## 1. Verified repository baseline

| Existing boundary | Reuse and constraint |
|---|---|
| [Protected gateway](../../BlankPage-Web/backend/gateway.py), [session](../../BlankPage-Web/backend/api/session.py), [common API checks](../../BlankPage-Web/backend/api/common.py) | Preserve gateway authentication, session expiry and current-user lookup. Use exact Origin validation on browser mutations. A Google grant cannot sign a user into BlankPage. |
| [Projects API](../../BlankPage-Web/backend/api/projects.py) and [dataset processing](../../BlankPage-Web/backend/engineering_data.py) | Reuse owned_project, bounded 50 MiB dataset ingestion and the ownership recheck after reading the body. Important uploads preserve original bytes. Ordinary processing does not guarantee that the original bytes remain available. Never label a regenerated dataset as the original. |
| [Local storage](../../BlankPage-Web/backend/engineering_storage.py) | Project and global roots return local Path objects. Keep those contracts intact. Drive objects need explicit remote operations and cannot safely stand in for local paths. |
| [SQLite store](../../BlankPage-Web/backend/engineering_store.py) and [archive](../../BlankPage-Web/backend/engineering_archive.py) | Reuse owner/project keys, scoped transactions, archive pair verification and Windows protection. Do not repurpose archive rows as a token vault or replace local originals. |
| [Memory contract](../../BlankPage-Web/backend/memories/frank/__init__.py) and [synthetic tests](../../BlankPage-Web/backend/tests/test_cloud_hub_contracts.py) | FrankScope, require_current_scope and FrankMemoryStore exist. Only a test fake provides storage. Matching scopes alone cannot authenticate a user. No application wiring was found. |
| [Retention review](../../BlankPage-Web/backend/retention_review.py) and [review Diary](../../BlankPage-Web/backend/review_diary.py) | Reuse protection, reference and version checks. These are local review mechanisms, not authorization for remote disposal. |
| [Starlette routes](../../BlankPage-Web/backend/app.py), [Worker](../../BlankPage-Web/deploy/src/worker.ts), [Render](../../render.yaml) | No Drive routes or OAuth callback found. Worker allowlists methods and paths, rejects upstream redirects and HTML, and forwards only selected headers and the session cookie. The repository Render definition contains an SPA fallback only. Live routing is unverified. |
| [Dependencies](../../BlankPage-Web/backend/requirements.txt) and [container packaging](../../BlankPage-Web/backend/Dockerfile) | Gemini support exists. No dedicated Drive client or web OAuth flow is declared. The Docker build copies selected packages only. Preserve the Windows runtime and avoid unconditional imports in unrelated targets. |

## 2. Proposed module and contracts

Use the requested package under the existing backend import root. Separate
the Starlette boundary from provider code, consistent with the existing api
package. These paths are proposals only.

```text
BlankPage-Web/backend/
  api/google_drive.py         authenticated routes and safe response mapping
  google_drive/
    __init__.py               no import-time work
    README.md                 configuration, contracts and recovery runbook
    oauth/                    transactions, bindings and protected token store
    client/                   Drive v3 transport and provider error mapping
    storage/                  ownership checks, folder registry and sync jobs
  memories/frank/             existing provider-independent contract
```

Only storage may orchestrate file operations. Keep the transport private.
Pass a trusted, backend-derived context to every operation. It carries the
user, active binding and revision, operation, area and applicable project or
topic. Jobs must supply a still-valid delegated grant and recheck it at use.
Never accept Google identity, provider paths, access rights or ownership from
browser parameters. Return application IDs, safe metadata and status only.

| Boundary | Proposed interface | Required behavior |
|---|---|---|
| OAuth | begin, complete, status, disconnect, credential_for | One-time session-bound transaction, verified identity and binding revision. Only the internal client can obtain short-lived authorization. |
| Client | metadata, list_page, create_folder, upload, download, set_trashed | Fixed Google endpoints, restricted response fields, bounded streaming and timeouts. No generic URL proxy, sharing, permanent delete or empty-Trash method. |
| Storage | ensure_layout, list_assets, put_asset, get_asset, request_removal, restore | Resolve registered objects, enforce policy for each action, reconcile ambiguous outcomes and return safe state. Removal requests do not dispose of data. |
| Frank adapter, deferred | read, correct, request_removal | Implement the existing interface behind a separate consent gate. Reconstruct the current grant independently, validate fact ownership and revision, then check FrankScope. No model access to tokens or provider IDs. |

**Proposed local metadata.** Use additive, separately reviewed SQLite changes
under the approved data root. Reuse engineering transactions for engineering
jobs. Keep user-level bindings independent of any single project. Record
binding ID, user, verified issuer/subject, revision, status and vault reference.
Map each logical folder and asset to its binding, expected parent, owner,
classification, application ID, remote ID, version, digest and protection state.
Persist a unique operation key per binding revision, object version and action.
Use composite ownership constraints and reject conflicting mappings. Neither
database IDs nor Drive IDs are capabilities. Keep raw grants out of job records.
Never hold a SQLite transaction open while calling Google.

## 3. Authorization and credential lifecycle

1. A signed-in user initiates a same-origin POST through the protected gateway.
   Validate session, Origin and intent. Generate short-lived, single-use state,
   nonce and PKCE S256 material. Bind them to the initiating session, user,
   expected client, callback and action. Keep the verifier server-side.
2. Return a fixed-provider authorization URL in private, non-cacheable JSON.
   The browser navigates to Google. The public OAuth client ID is necessarily
   visible in the authorization request. No client secret, access token,
   refresh token or ID token reaches the UI.
3. Proposed callback path only: `/api/google-drive/oauth/callback`. Use a
   top-level GET under the session cookie path. Validate the same live session,
   consume state atomically and reject missing, duplicate, replayed or mismatched
   parameters. Parse decoded values without relying on raw query order.
   Handle denial without linking. Do not weaken existing mutation Origin checks
   to accommodate a cross-site return.
4. Exchange the code on the server. Verify the signed ID token using the
   provider library, issuer, audience, expiry and nonce. Check granted scopes.
   Bind by verified issuer and stable subject, never email. Reject conflicts
   under the proposed exclusive-binding rule. Avoid linking on partial failure.
5. Return a minimal no-store JSON completion in a separate tab and let the
   original UI query authenticated status. Never echo the code or tokens.
   Before acceptance prove that callback queries are excluded from access
   logs, analytics, referrers and the SPA. If this cannot be guaranteed, stop
   and redesign the callback before registration.
6. Keep access tokens short-lived and in backend memory. Request offline
   access only for approved background work. Encrypt refresh tokens separately
   per binding under the approved Windows identity and restricted ACLs. Use a
   single refresh lock per binding, recheck revision before saving and replace
   rotated tokens atomically. Missing refresh authority blocks unattended jobs.
   Never reuse grants from another account or export grants in key backups.
7. Disconnect first disables the binding, increments its revision, cancels
   outstanding work and clears caches. Attempt provider revocation securely,
   retire local credentials and report unresolved revocation separately.
   Reconcile in-flight operations without issuing new Drive calls after
   disconnection. Existing files stay in Drive. Reconnect requires fresh
   authorization, ownership and root verification. Account change creates
   a new empty binding without automatic transfer.

**Routing gate.** A proposed path is not a registered URI. Prove that the
public frontend origin routes these exact API paths to the intended Worker
before SPA fallback. Narrowly allowlist only the required methods. Verify
session continuity, error responses, query preservation and cache headers.
Do not rely on upstream HTML or redirects or bypass Gateway authentication.

## 4. Private layout and file operations

[Batch 2](BP-POLICY-DATA-01.md#cloud-hub-batch-2) · **OWNER APPROVED · 2026-12-19**

These policy amendments take precedence over the historical Batch 1 layout.
Implementation requires separate authorization.

| Decision | Required boundary and future acceptance tests |
|---|---|
| D-04 | Keep long-term Owner-only User Activity Diary summaries outside user-controlled Drive storage and Temporary cleanup. Test immutable Internal User ID isolation and denial of all ordinary user reads, edits and deletions. Never repurpose the diary slot or merge other diaries, memory or history. |
| D-05 | Preserve original bytes during conversion. Confirm permanent cloud original deletion leaves local files and Markdown untouched. Active Markdown downloads require no AI. Deleting Markdown alone starts ten calendar days of backend isolation. Test same-user matching-hash re-upload without conversion, wrong user and filename-only rejection, blocked project access, restore races and verified permanent removal at deadline. The current Trash-only design cannot satisfy permanent deletion. Keep it disabled pending separate implementation authority. |
| D-06 | Malaysia Time (UTC+8). Exclude upload Day 0. Test Day 10 notification at approximately 04:00 and Day 11 follow-up if unanswered. An explicit extension retains the entire batch for another ten calendar days. Continued non-response after the second notification authorizes eligible Temporary cleanup. Test both this and explicit permission against ownership, classification, authorization and dependency checks. Block active projects and tasks, protected data and D-05 pending Markdown. Individual Trash moves only. Never automatically empty Trash. |

No OAuth, new provider method or job
is authorized. A missed notice or expired grant cannot authorize a move.
Delivery evidence and the post-notice cutoff must be defined before execution.

### [Batch 3 decision record](BP-POLICY-DATA-01.md#cloud-hub-batch-3) · 2026-12-19

| Decision | Owner status | Connector boundary |
|---|---|---|
| D-07 | APPROVED | Never automatically delete protected data. Explicit user deletion of an original requires permanent removal of the cloud original and all covered system-controlled copies. Never touch the user's local files. D-05 Markdown remains independent with ten-calendar-day same-user reuse before permanent deletion unless restored. D-06 Temporary files go to Google Drive Trash only after notification, authorization and eligibility checks. Never automatically empty Trash. |
| D-08 | APPROVED | Owner-only system Memory maintenance, correction and deletion. No direct ordinary user viewing, editing, correction or deletion. No V0 user management UI or renaming. Internal interfaces confer no user access. |
| D-09 | APPROVED | V0 Early Access targets approximately 10 users. V1 adds approximately 20, up to approximately 30 total. Recovery Package generation, user-managed recovery and lost-package self-service are deferred. Advanced encryption-key recovery awaits V1/V2 evaluation. Owner-assisted password reset must never retrieve or expose the original password. |

Suspend deletion for Owner review on uncertain ownership, classification,
deletion scope or dependencies. Apply corresponding actions to backups where
supported and reconcile deletion records before releasing a restore. Never
reintroduce deleted content. Selective backup erasure may be unavailable
and has not been verified. The transport contract has no permanent delete
method. D-07 records a requirement, not authority to extend the connector.
CH-01-A through CH-01-D remain pending.

### Private storage operations

[BP-POLICY-DATA-01 Batch 1](BP-POLICY-DATA-01.md) — **OWNER APPROVED**.
The former Drive diary area is reserved and must not hold D-04 records. The Owner Engineering
Diary and System Diary remain separate long-term archives outside this
connector. Neither archive, the User Diary nor system logs qualify for
ordinary 240-hour cleanup under Batch 1. System logs require Owner
review. Do not export issue evidence, logs or raw context to a user's diary.

```text
BlankPage Cloud Hub/
  memories/
    frank/
  diary/
  original-materials/
  important-uploads/
  temporary/
```

Provision only after authorized connection. Use one private My Drive root
per verified binding. Do not adopt name matches. Serialize creation per
binding, persist operation IDs before creation and reconcile interrupted
creates before issuing another one. Verify ownership, folder type, parent
chain and private permissions. If the root is missing, shared, moved or
ambiguous, suspend writes and reconcile. Reject shortcuts and shared drives.
History Timer stays in the backend. No Miru memory, repository synchronization
or automatic conversion of Diary entries into memory.

**Data flow:** authenticated request → local ownership and classification
checks → local save and registered operation → authorized storage adapter →
Drive client → remote verification → committed sync status and sanitized event.

- **Upload.** Explicitly enroll eligible objects only. Reject secrets, environment
  files, repository content and unclassified data. Retain local-first behavior.
  Preserve approved original bytes before transformation. Verify both important
  copies independently. Encrypt private payloads under the approved recovery
  design before upload. Treat resumable-upload URLs as sensitive. Verify the
  returned identity, parent, size, version and ciphertext integrity before
  marking synchronized. Never discard the local copy on cloud failure.
- **List.** Start with owner-scoped local mappings. Restrict provider lookups
  to the expected parent and registered objects. Revalidate each result, exclude
  trashed items in normal views and scope pagination cursors to the user,
  binding revision and query. Never expose a general Drive browser.
- **Download.** Resolve the application ID, check current session, binding,
  object ownership, category and version, then verify integrity before releasing
  authenticated plaintext. Bound memory and file size. Use private, no-store
  responses and safe filenames. Never return provider download URLs.
- **Removal and restore.** A request records intent only. No automatic disposal
  in this plan. Future authorized actions must repeat all ownership, hold,
  protection, reference and version checks immediately before acting. Only
  individual files may move to native Trash. Restore through a separately
  authorized operation after validating the target parent and collisions.
  Reconcile every copy independently. Never automatically empty Trash.
  This Trash-only flow cannot perform D-05 permanent deletion.
  Disclose [Google's normal 30-day Trash expiry](https://developers.google.com/workspace/drive/api/guides/delete).
- **Failure.** Deny missing authorization and conceal foreign object existence.
  On invalid grants stop jobs and require reconnection. Distinguish permission
  denial from quota exhaustion. Bound retries with backoff for safe reads only.
  On timeout or uncertain writes reconcile by operation ID before resubmission.
  Freeze on drift or conflicting ownership. Keep local functionality available.
  Operational audit records contain only opaque IDs, UTC time, operation, reason code and result.
  Never log credentials, query strings, raw provider errors, filenames or content.

## 5. CH-02 readiness and decision gates

**Unknown account state.** No Console or account inspection occurred. Do not
infer readiness from Gemini, repository declarations or published limits.

| Prerequisite | Evidence required before use |
|---|---|
| Existing project | Verify project identity, Drive API enablement, authorized operator, web client, quota, storage capacity and zero-cost eligibility. Stop on billing or expanded access. |
| Consent | Verify [Branding, Audience, Data Access](https://developers.google.com/workspace/guides/configure-oauth-consent), publishing status, test users and any organization restrictions. |
| Least privilege | Propose [drive.file](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) for app-created or explicitly selected files and [openid](https://developers.google.com/identity/openid-connect/openid-connect) for validated subject identity. Neither grants application ownership. No full Drive, email or profile access. Verify narrow-scope metadata availability before relying on it. Fail closed rather than silently broadening scope. |
| Redirect | Prove the complete cross-origin return path described above. Google requires an [exact registered redirect URI](https://developers.google.com/identity/protocols/oauth2/web-server). No production URI selected. |
| Grant lifetime | Current publishing status unknown. External Testing with Drive scope normally yields a [seven-day refresh token](https://developers.google.com/identity/protocols/oauth2). One grant may expire before the Day 10 notice. Test expiration synthetically and require fresh consent when necessary. |
| Dependencies | Evaluate compatible pinned releases of google-auth, google-auth-oauthlib and a Drive v3 transport before installation. Verify PKCE, refresh, timeout and retry controls. No dependency change here. |

**Configuration names only.** Reuse BLANKPAGE_DATA_ROOT, BLANKPAGE_PUBLIC_ORIGIN
and GATEWAY_SECRET for their existing roles. Proposed backend-only settings:
GOOGLE_DRIVE_CLIENT_ID, GOOGLE_DRIVE_CLIENT_SECRET, GOOGLE_DRIVE_REDIRECT_URI
and BLANKPAGE_ENABLE_CLOUD_HUB (default off). Use protected server injection
for the client secret. No global refresh-token variable, Vite value, Worker
OAuth secret or reuse of Gemini credentials. Unavailable configuration must
leave ordinary application startup unaffected.

All [CH-01 decisions](CH-01-decisions.md) remain **PENDING**:

- **CH-01-A** — Existing OD-02 platform previews remain separate. D-06 replaces
  the earlier 240-hour proposal for Temporary uploads. Scheduling and operational
  authority remain pending. Original materials and important uploads are
  never automatically removed.
- **CH-01-B** — Persistent Frank memory stays off. Require explicit topic
  consent and immediate suspension on withdrawal. Ninety days is a proposed
  review interval only. D-08 rules out direct user Memory management.
- **CH-01-C** — Exclusive binding, recovery and account-change procedures need
  owner approval before linking any account.
- **CH-01-D** — DPAPI protects local operational keys only. The earlier offline
  package proposal is deferred under D-09. V0 key custody, encryption and
  safe restore procedures still require approval. Keep private uploads blocked
  until resolved. A backup review date never authorizes automatic deletion.

## 6. Staged implementation and acceptance

Each row describes future work. No stage below has been executed by this plan.

| Stage | Scope | Dependencies | Required tests | Acceptance gate |
|---|---|---|---|---|
| A — Foundation | Define package, immutable context, provider protocols, disabled feature and fake transport. | Separate source authorization and CH-03 contracts. | Import with missing config, deny stale scope, run existing local regressions. | No network, schema, route or startup side effects while disabled. |
| B — OAuth | Build server flow, encrypted vault, refresh, disconnect and recovery state machine against fakes. | A, CH-01-C/D for binding and custody, callback design. | Replay, wrong user, duplicate parameters, invalid nonce, concurrent refresh, revoked and missing grants. | Fail closed, no leaked tokens, stale jobs denied. No real account required. |
| C — Client | Implement bounded Drive v3 transport using injected credentials. | A and B interfaces, reviewed dependency choices. | Mock pagination, partial transfers, 401/403/404/429/5xx and uncertain writes. | No arbitrary endpoints, cross-binding credential reuse or blind write retries. |
| D — Folders | Reconcile private root and five logical areas. | C, CH-01-C and reviewed metadata schema. | Concurrent initialization, restart, duplicate names, moved/shared folders and shortcuts. | Exactly one verified mapping per area and binding or safe suspension. |
| E — Storage | Integrate opt-in local save, sync, list, download, removal requests and restore with synthetic objects. | D, CH-01-D for private data, A/B policy decisions for retention and memory respectively. | Round-trip bytes, checksum mismatch, outage, changed version, protected pair and denied removal. | No local loss or false sync success. Memory and disposal remain disabled without approval. |
| F — Isolation and regression | Exercise two users, separate agents and the full mocked gateway path. | A–E and applicable decisions. | Cross-user IDs and cursors, revoked consent, recovery drill, secret scanning, current archive, retention, Diary, session, Worker and frontend regressions. | No unauthorized reads or mutations. Existing behavior passes. Record gaps before live approval. |
| G — Live acceptance | Separately approved isolated accounts and synthetic files only. Plan cleanup and evidence before creation. | F, approved CH-02 evidence, exact URI, quota, cost and explicit live authorization. | Consent, refresh, two-user denial, private layout, upload/list/download integrity, disconnect and reconnect. Test Trash/restore only with specific permission. | Sanitized evidence per case, test resources accounted for, no production changes. Separate release review required. |

**Next boundary:** review this plan and authorize Stage A separately. Account
configuration, real OAuth, cloud writes, migrations, disposal and deployment
remain outside the planning task.
