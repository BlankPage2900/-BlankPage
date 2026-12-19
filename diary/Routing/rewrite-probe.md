> Historical snapshot of `rewrite-probe/README.md` · Record date Unknown

# Isolated rewrite probe

Requires Node.js 22 or later. No installation, environment files or provider login needed locally.
From this directory run `node --test probe.test.mjs`, then `node local.mjs`.
Open the printed localhost URL in a fresh Chrome profile and select **Run checks**.
Use the exact hostname printed so the browser accepts the Secure test cookie on localhost.
Stop the simulator with Ctrl+C. The simulator models routing in process and cannot verify a CDN.

## Future isolated test only

Requires separate permission. Use a dedicated synthetic site and a separate module Worker.
Publish only `public/` as static content. Use `worker.mjs` as the probe Worker entrypoint.
Give it only the non-sensitive text binding `TEST_ORIGIN` with the exact HTTPS test site
origin, without a trailing slash. No custom domains, storage, service bindings, or upstreams.
Do not publish any static resources at API paths. Set these **rewrites** in this order,
substituting the actual temporary Worker hostname.

| Source | Destination |
| --- | --- |
| /api | https://TEST-HOST/api |
| /api/* | https://TEST-HOST/api/* |
| /* | /index.html |

Use a clean browser context with normal caching. Expect 19 passes. The console shows
raw query SHA-256 pairs for diagnostics. The unsigned query checks compare decoded
parameters sorted by name, preserving duplicate order. A failure, redirect,
missing result, or private response reused between identities blocks routing approval.
The session markers A and B are public synthetic labels with no access privileges.
The runner uses sequential sessions, clears them on successful logout, and never reads
the cookie from JavaScript. On interruption close the temporary profile.

For an independent concurrency check open two fresh browser profiles on the test site.
In each profile's developer console run
`await fetch('/api/session?actor=A',{method:'POST'})` using B in the second profile.
Reload both pages. In browser storage check the host-only rewrite_probe cookie, Secure,
HttpOnly, SameSite=Lax and Path=/api. Alternate profiles while running
`await (await fetch('/api/cache')).json()` and require the correct actor and fresh ID
every time. Run `await fetch('/api/session',{method:'DELETE'})` in each and confirm
`(await fetch('/api/session')).status` is 401. Never use a real login or private input.
Close both profiles and retire only the temporary resources after authorized testing.
