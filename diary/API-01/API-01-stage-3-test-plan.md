> Historical snapshot of `API-01-stage-3-test-plan.md` · Record date Unknown

# BlankPage V0 — API-01 Stage 3 credential handoff

**Planning only. Live requests NOT AUTHORIZED. Production HOLD.**

The owner confirmed all six variables in the original Windows PowerShell session.
The earlier preflight inspected a different process. Keep the original terminal
open. No Bootstrap repeat, file-based credential handoff or new login is needed.
Presence alone does not establish that Google accepts the rotated keys.

## Test boundary

| Order | Fixed backend identity | Environment variable | Model and purpose |
|---|---|---|---|
| 1 | Agent.FRANK | GEMINI_API_KEY_MAIN | gemini-3.1-flash-lite, one MAIN request |
| 2 | Agent.KOMORI | GEMINI_API_KEY_KOMORI | gemini-3.1-flash-lite, one independent KOMORI request |

[The shared helper](../../BlankPage-Web/backend/blankpage_shared/gemini.py#L28)
selects MAIN for both Miru and Frank. Check Miru offline only. A successful MAIN
call does not test Miru's persona or UI. The model comes from
[api/chat.py](../../BlankPage-Web/backend/api/chat.py#L16). Komori has no dedicated
model or application caller. Using the same model for Komori is a test choice.

The owner must separately authorize these two provider-only calls. For each
key's Google project, confirm Gemini Developer API access, permission to call
generateContent on this model, compatible key restrictions, available free quota
and no charge risk. If either project is uncertain, stop before live mode.
The SDK targets generativelanguage.googleapis.com with Vertex AI disabled.
No Cloudflare, Render, Gateway, Google Drive or user account access is needed.

The [application chat route](../../BlankPage-Web/backend/api/chat.py#L32) exists despite
the older README statement. It requires chat enablement, both role files,
an authenticated matching owner, confirmation, permitted gemini_text access and
operation approval. It accepts Frank and Miru only. Do not call it or grant
application permissions for this test. No server, tunnel or Worker deployment.

## Owner commands for later execution

Use the original VS Code Windows PowerShell 5.1 session. Do not run from a new
terminal, a task runner or a transcript/debug session. Do not display environment
variables. The immediate Python child inherits the process environment in memory.
No credential is interpolated into commands, copied via clipboard, saved to a
file or returned to Codex. The child drops the gateway and generic Google key
variables before importing the SDK. Only the selected key authenticates each
approved request to Google. The parent environment is unchanged.

### 1. Prepare and check offline

Paste this block into the existing terminal when ready. The single-quoted
here-string contains only static code. The closing marker starts at column one.

```powershell
$backend = '[user-home]\OneDrive\Documents\GitHub\空白BlankPage\BlankPage-Web\backend'
$python = '[user-home]\AppData\Local\Programs\Python\Python312\python.exe'
$probe = @'
import os, sys, logging, contextlib
logging.disable(logging.CRITICAL)
mode = sys.argv[2]
def guard(event, args):
    if mode == 'offline' and event in ('socket.connect','socket.getaddrinfo','socket.sendto'):
        raise PermissionError('offline')
sys.addaudithook(guard)
for name in ('GATEWAY_SECRET','GOOGLE_API_KEY','GEMINI_API_KEY','SSLKEYLOGFILE'):
    os.environ.pop(name, None)
sys.path.insert(0, sys.argv[1])
def run():
    from blankpage_shared import gemini as g
    main, komori = 'GEMINI_API_KEY_MAIN', 'GEMINI_API_KEY_KOMORI'
    if not all(os.environ.get(k, '').strip() for k in (main, komori)):
        return 'BLOCKED missing credential'
    if os.environ[main] == os.environ[komori]:
        return 'BLOCKED duplicate credentials'
    agents = {'MAIN': g.Agent.FRANK, 'KOMORI': g.Agent.KOMORI}
    try:
        if mode == 'offline':
            for agent in (g.Agent.FRANK, g.Agent.MIRU, g.Agent.KOMORI):
                g.check_configuration(agent)
            return 'PASS'
        if mode not in agents:
            return 'BLOCKED invalid mode'
        reply = g.generate_content(agents[mode], model='gemini-3.1-flash-lite',
            contents='Reply only OK.', character='Synthetic connectivity check.')
        return 'PASS' if (reply.text or '').strip() == 'OK' else 'FAIL unexpected reply'
    except g.GeminiConfigurationError:
        return 'FAIL configuration or access'
    except g.GeminiRequestError:
        return 'FAIL provider or transport'
try:
    with open(os.devnull,'w') as sink, contextlib.redirect_stdout(sink), contextlib.redirect_stderr(sink):
        result = run()
except Exception:
    result = 'FAIL local or SDK error'
print(result)
sys.exit(0 if result == 'PASS' else 1)
'@
$probe | & $python -I -B - $backend offline 2>$null
$offlinePassed = ($LASTEXITCODE -eq 0)
```

Require a visible PASS and exit code zero. Missing output, errors or interruption
block the next step. Do not retry automatically. No key values or raw errors
should be shared. Keep the same session and environment for the next steps.

### 2. MAIN — only after separate live approval

```powershell
$mainPassed = $false
if ($offlinePassed -eq $true) {
    $probe | & $python -I -B - $backend MAIN 2>$null
    $mainPassed = ($LASTEXITCODE -eq 0)
} else { 'BLOCKED' }
```

Stop unless MAIN visibly returns PASS with exit code zero.

### 3. KOMORI — only after MAIN passes and live approval covers both keys

```powershell
if ($mainPassed -eq $true) {
    $probe | & $python -I -B - $backend KOMORI 2>$null
} else { 'BLOCKED' }
```

## Decision and safe reporting

Each live command makes one helper invocation. A short nonempty synthetic
character instruction selects the existing 30-second timeout and one-attempt
branch. The helper adds its built-in language policy. No Skill content, files,
history or user data are supplied. The prompt requests one word, without a hard
output token cap. No retry, model substitution or credential fallback.

- **PASS** requires offline PASS and both independent calls returning exactly
  OK after trimming, with zero exit codes. Record only mode and status.
- **FAIL** includes rejected access, request errors and empty or unexpected
  replies. An unexpected reply alone does not prove a key is invalid. The helper
  groups failures, so do not infer an HTTP status, quota failure or revocation.
- **BLOCKED** applies to missing prerequisites, unapproved calls or skipped
  checks. Stop on the first failure. Review project access and quota privately
  before any separately authorized retry. Never share headers, response bodies,
  tracebacks, environment dumps or screenshots containing credentials.

Even a dual PASS establishes provider connectivity only. Worker v3 deployment,
gateway authentication, end-user chat and Komori application integration remain
outside this plan.
