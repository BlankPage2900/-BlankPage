# Google Drive foundation · CH-04 Stage A

This package contains standard-library contracts only. It registers no
provider, routes, jobs, database tables or application startup hooks.
See the [connector plan](../../../docs/cloud-hub/CH-04-google-drive-connector-plan.md)
and [pending decisions](../../../docs/cloud-hub/CH-01-decisions.md).

## Configuration

The effective default is `BLANKPAGE_ENABLE_CLOUD_HUB=false`. Importing the
package does not inspect the environment. An explicit `CloudHubConfig.from_env()`
reads only that flag. Tests may provide a mapping. Only the text `true`
(case insensitive, ignoring surrounding whitespace) opts in. Missing or
unrecognized values disable the feature. No environment file is required.

No application code consumes this flag yet. Even an enabled configuration
cannot initiate OAuth, access Drive or enable memory. Future integration
must call `require_enabled()` before provider construction or work.

## Boundaries

| Contract | Future implementation obligations |
|---|---|
| [OAuthProvider](oauth/__init__.py) | Bind a single-use transaction to a verified backend session. Never expose Google tokens through status or application responses. |
| [TokenStore](oauth/__init__.py) | Store only encrypted grant envelopes keyed by user, binding and revision. Bytes alone do not prove encryption. Keep access tokens short-lived in memory. |
| [DriveClient](client/__init__.py) | Internal transport only. Authorize the binding, restrict endpoints, validate remote metadata and bound streams. No deletion or Trash API is provided. |
| [CloudHubStorage](storage/__init__.py) | Use application IDs and independently verified ownership. Resolve providers only after authorization. A removal request carries intent only. |

The backend must construct the current scope independently from trusted
state for every operation. Pass no current grant for disconnect, revocation
or unknown ownership. The scope helper checks the feature flag, identity,
revision, area, resource and operation. It cannot replace session, project,
object, version, consent or provider permission checks. Never derive both
arguments from a browser request. Use only fixed error codes at the boundary.

The five area labels grant no access. Frank remains behind its separate
memory contract. No Diary ingestion, Miru implementation, permanent deletion,
retention policy or recovery mechanism is included. Stage B requires approval.

## Offline checks

From the backend directory with Python 3.12, run the isolated suite with
`python -I -B tests/test_google_drive_foundation.py`. It uses synthetic
in-memory fakes and a separate interpreter for import checks.
