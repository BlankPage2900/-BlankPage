# CH-04 Stage A — Google Drive module foundation

**PASS · Disabled by default · Stage B awaiting separate approval**

Scope follows [Stage A of the connector plan](CH-04-google-drive-connector-plan.md).
Only the seven files below were added. Existing application code and the
eleven previously untracked files were preserved.

| File | Purpose |
|---|---|
| [google_drive/__init__.py](../../BlankPage-Web/backend/google_drive/__init__.py) | Typed flag, immutable binding and fixed error codes |
| [oauth/__init__.py](../../BlankPage-Web/backend/google_drive/oauth/__init__.py) | OAuthProvider and TokenStore protocols |
| [client/__init__.py](../../BlankPage-Web/backend/google_drive/client/__init__.py) | DriveClient and remote metadata contracts |
| [storage/__init__.py](../../BlankPage-Web/backend/google_drive/storage/__init__.py) | Five areas, operations, immutable scope, guard and CloudHubStorage protocol |
| [Module README](../../BlankPage-Web/backend/google_drive/README.md) | Configuration semantics and future integration boundaries |
| [Foundation tests](../../BlankPage-Web/backend/tests/test_google_drive_foundation.py) | Isolated import and synthetic contract checks |
| CH-04-stage-A-report.md | This acceptance record |

## Verification

Windows Python 3.12, isolated mode with bytecode writes disabled. The full
suite used a temporary data root, synthetic accounts and mocked provider calls.
The first baseline harness blocked the Windows asyncio internal socket pair,
causing one test error. Allowing that loopback pair while keeping external
connections blocked resolved the harness issue without changing application code.

| Run | Passed | Failed |
|---|---:|---:|
| Corrected pre-change backend baseline | 46 | 0 |
| New Stage A suite alone | 8 | 0 |
| Complete backend suite after changes | 54 | 0 |

The combined count includes the eight new tests. A fresh Python interpreter
without site packages imported all four package levels with environment reads
and thread starts trapped. Audit guards detected no network, SQLite, child
process, non-code file access or filesystem writes during import.

Other checks covered disabled and invalid flags, explicit opt-in, flag-only
configuration reads, immutable validated contexts, mismatched users, bindings,
revisions, resources, areas and operations, absent grants, fixed error codes
and synthetic vault and download behavior. Unauthorized synthetic requests
did not reach the fake transport.

## Remaining boundaries

`BLANKPAGE_ENABLE_CLOUD_HUB` defaults to false. There is no application
wiring, provider implementation or operational credential store. Scope checks
are preconditions only. Real ownership, authorization, encryption and Drive
behavior remain unverified. No settings, routes, schemas, Frank behavior,
frontend, Worker or deployment changed. No dependencies were installed.

The [CH-01 decisions](CH-01-decisions.md) remain pending. [CH-02](CH-02.md)
account evidence, callback validation and Stage B authorization remain open.
No OAuth flow, HTTP traffic, cloud resources, background jobs or deletion
operations were introduced.
