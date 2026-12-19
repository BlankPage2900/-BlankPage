> Historical snapshot of `stage-1.5F-3-report.md` · Record date Unknown

# Stage 1.5F-3 — Isolated rewrite compatibility

## Preflight · 18 December 2026

Recorded before creation. Names are proposed targets until provider IDs are verified.

- Cloudflare Worker `blankpage-rewrite-probe` on `evantan2900.workers.dev`. Name absent from account. Requests used today 4 of 100,000.
- Render Static Site `blankpage-rewrite-test` in My Workspace. Hobby usage 2 of 25 services, 33 of 500 pipeline minutes, 0 MB of 5 GB bandwidth.
- Independent GitHub source `BlankPage2900/blankpage-rewrite-test-15f3`. Name available. Only the two synthetic static files are intended for that repository.
- Reviewed the six files in `rewrite-probe/`. No production backend, secret, account data, VPC binding or proxy upstream is needed.

| Reviewed upload | SHA-256 of local file |
|---|---|
| worker.mjs | 386690D6D2DDDA108B5B6A666F024DCB3EC79C4F1BEAF5E2A7FE13BA7BB5ACCA |
| public/index.html | AD7BC5EEC0786C17B7B6000BB81BEB002C2687A01760CA50215E9D2CF9AE6662 |
| public/run.js | 0547B519508390A1BA4B7D9688A2A40A989F88201710B44163256AF137DC44AB |

## FAIL — exact query preservation

Local Node tests passed 5/5. Chrome Incognito on the real Render hostname passed 16/18. The temporary site srv-dcihfs61egvs73bo3e70 ran deployment dep-dcihfse1egvs73bo3eu0 from temporary main [identifier removed] (index.html and run.js only). Worker tag [identifier removed] ran the reviewed module with TEST_ORIGIN set to the HTTPS test site. Render rewrote /api and /api/* to the corresponding paths on blankpage-rewrite-probe.evantan2900.workers.dev before /* to /index.html.

Passed checks 1–2, 4 and 6–18 include root and nested API routing, UTF-8 POST and Origin, PNG attachment digest, guest 401, synthetic A and B sessions with fresh private responses, DELETE with Origin and logout for each, no stale identity, JSON 404 and 502, SPA fallback and unchanged browser URL. HTTPS confirmed host-only Path=/api, Secure, HttpOnly, SameSite=Lax, Max-Age=300 and private, no-store. Sequential synthetic sessions cannot prove production user isolation.

Failed checks 3 and 5 require exact query bytes. Independent 262144-byte POST controls returned HTTP 200 and matching body SHA-256 both directly and through Render. The direct Worker query digest was 6f46d8eded3d53c77a87eef5982d54b951035568360bfa753f0647fafcd89031. The Render digest 492eee5cd42479247deea2c976517a34cd4e65c83986cd35e84e09bfaedc49d9 matched these normalized bytes exactly.

    ?filename=test%20data%2B%26%E6%B5%8B.csv&tag=a&tag=b&empty=&id=123
    ?empty=&filename=test+data%2B%26%E6%B5%8B.csv&id=123&tag=a&tag=b

Decoded form values survived this sample. Hold Stage 1.5F pending review of query ordering, plus decoding and raw signatures. No production requests or configuration changes. No multipart or real backend test.

## Cleanup

BLOCKED. The dedicated Incognito window was closed and verified absent. GitHub showed only the expected main commit, zero forks and zero open issues. Windows browser automation repeatedly failed to identify the foreground process before Render deletion. Stopped at the first cleanup blocker as requested. All three resources remain pending deletion and endpoint verification. Local Git status retained the nine existing modifications and probe directory plus this untracked report.
