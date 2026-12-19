> Historical snapshot of `BlankPage-Web/deploy/V0-DEPLOYMENT.md` · Record date Unknown

# Architecture B deployment

Render serves the React site. On the approved Cloudflare-proxied HTTPS hostname,
Cloudflare intercepts /api and /api/* before Render's SPA fallback. The Worker
forwards allowlisted requests to a separate Access-protected named tunnel.
Keep the D1 pilot and its identity store separate. Google Drive remains deferred.

## Alternative cutover without a domain (requires separate live approval)

Use this section instead of the custom-domain cutover below for a Render
external rewrite. The checked-in deployment settings remain closed. The gateway
uses the private service only when explicitly bound as `BLANKPAGE_BACKEND`.
That binding takes precedence over the Access hostname and never retries over
public HTTPS. Without the binding, the existing Access configuration still
applies. Do not enable the demo flag. The private service replaces the upstream
Access policy on this path, so review the binding and its permissions before use.

1. On Windows use the protected factory and private data directory described
   in steps 3–4 below. Keep the existing service identity for DPAPI. Set the
   public origin to the exact HTTPS Render site origin. Verify direct requests
   without gateway authentication get 403. Do not publish a Tunnel hostname
   or add a public ingress rule for this path.
2. In [Workers VPC](https://developers.cloudflare.com/workers-vpc/get-started/)
   check the existing tunnel and its connectors. Require QUIC over outbound
   UDP 7844, cloudflared 2025.7.0 or later, and the same loopback backend
   on every connector. Stop if billing or a replacement tunnel is requested.
   Under VPC Services select Create, choose HTTP, name it
   `blankpage-starlette`, select `blankpage-tunnel`, enter IPv4
   `127.0.0.1`, custom HTTP port 8000 only, and use the tunnel resolver if
   prompted. Select Create service. Record the service ID, not the tunnel UUID.
3. Before a separately authorized release, declare one top-level
   `vpc_services` entry in `wrangler.jsonc` with `binding` set to
   `BLANKPAGE_BACKEND` and `service_id` set to the returned ID.
   Set `workers_dev` to true only for the approved public gateway, keep
   `preview_urls` false and verify the existing Worker and Windows service
   share `GATEWAY_SECRET` through private configuration. No Access credentials
   are sent over VPC. Confirm the deploy identity can bind the service.
4. Confirm the exact workers.dev hostname in Settings → Domains & Routes.
   Prepare these Render **Rewrite** rules in `render.yaml` in order, replacing HOST.

   | Source | Destination |
   | --- | --- |
   | `/api` | `https://HOST/api` |
   | `/api/*` | `https://HOST/api/*` |
   | `/*` | `/index.html` |

5. Before releasing either change, run the offline checks below. For this
   variant only, pass the independently reviewed values as positional arguments
   to `python -I -B deploy/check_release.py DIST EXPECTED_SHA SERVICE_ID HOST`
   and `node deploy/worker-runtime.cjs BUNDLE SERVICE_ID`. HOST is the hostname
   without scheme. Without these arguments the checks require closed settings.
   Keep Blueprint and dashboard rules consistent. Verify on an isolated site
   first with synthetic data. Require JSON 401 for a guest session, exact
   Origin preservation, login cookie round-trip, refresh, DELETE logout,
   raw octet-stream upload with encoded filename, PNG download integrity
   and no cross-user cache reuse. The Worker is directly reachable and cannot
   rely on Render as proof of identity. If any check fails, stop cutover and
   restore the previous matched site and Worker configurations. Keep Windows
   private and never fall back to an unauthenticated origin.

## Prepare offline

Read the [release inventory and acceptance checklist](../Deployment/RELEASE-CANDIDATE.md)
before enabling any new capabilities. Keep provider credentials off by default.
Use `python -I -B deploy/check_release.py frontend/dist EXPECTED_SHA` on
a build with RENDER_GIT_COMMIT set. Use the actual full Git SHA for a release.
Do not stamp a dirty workspace with a previous revision.

- Use Node 22.22 or compatible and Python 3.12 with backend/requirements.txt.
  From BlankPage-Web run `python -I -B deploy/test_gateway.py`,
  `python -I -B backend/tests/test_access_boundaries.py` and
  `python -I -B deploy/test_public_api.py`. Node must be on PATH.
  The gateway test substitutes loopback HTTP for tunnel transport and uses disposable accounts.
- Run the repository root render.yaml build from a clean checkout. Leave Render Root
  Directory blank. PolicyReader needs docs/policy/v0. Publish only
  BlankPage-Web/frontend/dist. Use the /* rewrite to /index.html for SPA refreshes.
  No Python, secrets, API rewrites or VITE_ credentials on Render.
  A direct onrender.com preview supports static checks only.
- Review the deployment diff first. Existing untracked frontend imports must be
  included in the deployment commit. Do not upload local data or private configuration.

### Reproduce local checks

Run in PowerShell from BlankPage-Web with Node 22.22, Python 3.12, and the
existing development tools available. Use a fresh build directory or checkout.
The browser tests need local Chrome and playwright-core on NODE_PATH. The
runtime check uses Miniflare 5 from the Wrangler toolchain on NODE_PATH.
Do not install these in the frontend or publish test outputs.

```powershell
Push-Location frontend
npm ci
npm run build
Pop-Location
python -I -B deploy/check_release.py
$dist = (Resolve-Path frontend/dist).Path
python -I -B deploy/test_gateway.py $dist
python -I -B frontend/tests/session-local.py $dist
python -I -B frontend/tests/registration-closed.py
node --experimental-strip-types frontend/tests/registration-worker.mjs
Push-Location backend
python -B -m unittest discover -s tests
Pop-Location
wrangler deploy --dry-run --config deploy/wrangler.jsonc --outdir "$PWD/artifacts/phase2-worker"
node deploy/worker-runtime.cjs artifacts/phase2-worker/worker.js
cloudflared tunnel --config deploy/tunnel.ingress.example.yml ingress validate
cloudflared tunnel --config deploy/tunnel.ingress.example.yml ingress rule https://tunnel.invalid/api/session
cloudflared tunnel --config deploy/tunnel.ingress.example.yml ingress rule https://other.invalid/api/session
Push-Location frontend
node node_modules/vite/bin/vite.js build --mode review --outDir ../artifacts/phase2-review
node tests/navigation-regression.cjs ../artifacts/phase2-review
Pop-Location
```

Stop on any nonzero test exit. The release check compares known Render fields
and build output against a local allowlist. It does not contact Render or detect
every possible secret. The review build enables preview controls and must remain
separate from production. The browser fixture intercepts navigation and simulates
the SPA rewrite. The runtime test uses a simulated upstream. The tunnel commands
only inspect rules. Expect loopback for the matching API and 404 for other hosts
or non-API paths. No connector should be running during development tests.

## Protected cutover after domain and DNS approval

1. Verify Render's custom domain and certificate, then enable Cloudflare proxying
   with validated HTTPS to Render. Use one canonical frontend hostname. Disable
   alternate public entry points when possible. Keep the previous deployment
   available for rollback until the new route and site have been verified.
2. Create a dedicated Access service token and a self-hosted Access application
   covering the entire separate tunnel hostname. Allow only that token via
   Service Auth, with no bypass or interactive login policy. Verify denial without
   credentials before connecting the PC. Use a named tunnel, no Quick Tunnel,
   public listener, router port forwarding or alternate ingress.
3. Generate 32 random bytes in a password manager, encoded as 64 lowercase hex
   characters. Store this GATEWAY_SECRET only in Worker Secrets and the Windows
   backend service environment. Rotate both together. Set BLANKPAGE_PUBLIC_ORIGIN
   on Windows to the lowercase public HTTPS frontend origin without a port or trailing slash.
   Set BLANKPAGE_DATA_ROOT to an existing absolute, private, backed-up folder outside Git and sync
   directories. Use a non-admin account with read access to code and write access
   only to required data, temporary and cache directories. Restrict tunnel
   credentials to the connector account. Keep secrets out of commands and logs.
4. From BlankPage-Web/backend run
   `python -m uvicorn gateway:create_app --factory --host 127.0.0.1 --port 8000 --no-access-log`.
   Copy the ingress rules from tunnel.ingress.example.yml into private named
   tunnel configuration. Replace the reserved hostname and validate the rules
   again. For remotely managed tunnels use equivalent dashboard rules.
   Point the protected tunnel only at http://127.0.0.1:8000 with unmatched
   ingress denied. Stop the connector before switching services. Never run
   the development app:app on the connector port while the tunnel is enabled.
   Verify a direct loopback GET /api/materials without credentials returns 403.
5. Configure Worker secrets API_ORIGIN (exact HTTPS tunnel origin without path
   or trailing slash), ACCESS_CLIENT_ID, ACCESS_CLIENT_SECRET and GATEWAY_SECRET.
   Leave PUBLIC_DEMO unset. The demo flag is reserved for isolated formula tests.
   Review the existing blankpage-web deployment before replacing it. The checked-in
   wrangler.jsonc disables workers.dev and previews and has no hostname bindings.
   Configure approved routes for /api and /api/* including query strings before
   switching traffic. A pattern like HOST/api* also covers /api?query but reserves
   every path starting /api. Confirm no conflicting SPA paths. Keep tunnel hostname
   outside the Worker routes. Bypass CDN caching on both API and tunnel paths.
   Scope the route to HTTPS, enforce HTTPS at the edge and apply rate limits
   appropriate to the available plan for login, uploads and graph generation.
   Do not rely on dashboard-only route changes surviving the next Wrangler deploy.
   Record the approved route in the release configuration and dry-run it before use.
6. Deploy the API-only Worker from deploy/ with the reviewed bindings and
   wrangler.jsonc. Confirm Render serves / and a refreshed SPA deep link.
   An unknown API route must return JSON 404. Verify the tunnel rejects direct
   access and both the Worker and backend reject missing credentials.

## Acceptance and recovery

Use two synthetic accounts. Check login, Secure HttpOnly cookie, refresh, project,
raw CSV upload with encoded filename, dataset inspection, graph and PNG bytes,
cross-account denial, logout and replay rejection. Check API responses for
private, no-store and absence of CDN hits or Access cookies. Test the important
upload and restore flows separately with disposable files. Stop Uvicorn and the
connector separately and check visible errors and recovery. A materials response
alone cannot establish connectivity.

Keep the PC awake, online and running both processes. Local failures interrupt
all backend operations. For rollback close tunnel ingress first, restore the
previous verified Worker and routing together and revoke unused credentials.
Do not bypass Access, publish a raw backend URL or enable the demo for recovery.

### Recovery drill

1. Close ingress and stop writes before making a consistent backup of the full
   data root, including SQLite journals, account files, archives and uploads.
   Protect backups as credentials. Windows archive encryption uses the Windows
   user profile. Preserve its recovery keys securely. A database copy alone
   cannot recover these files. Stored paths may require the original drive and directory.
2. After a restart, check service identity, NTFS access, disk space, data root
   and clock before reconnecting. A new empty directory can look like data loss.
   Verify direct access returns 403. Confirm credential-free tunnel access is
   denied by Access. Reopen only the approved route and run synthetic login,
   existing project read, verified archive and PNG retrieval, then logout.
3. For a failed restore, stop the connector, retain the failed copy and recover
   from a separate known-good snapshot under the original Windows identity.
   Never overwrite the sole backup. Revoke old sessions before reopening after
   restoring older session state. Rotate affected service credentials if exposed.
4. Treat repeated 503 responses as possible missing Worker configuration,
   502 as possible upstream, Access redirect or connector failure, and 403 as
   possible Access, gateway or frontend origin mismatch. Inspect status and
   timestamps without recording request bodies, cookies, filenames or secrets.
   A Uvicorn restart test does not exercise Windows reboot or disaster recovery.
