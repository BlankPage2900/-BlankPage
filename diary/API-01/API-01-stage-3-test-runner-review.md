> Historical snapshot of `API-01-stage-3-test-runner-review.md` · Record date Unknown

# API-01 Stage 3 — Test runner diagnostic review

## KOMORI pair — implementation reviewed, live results pending

Runner SHA-256 `5F55FA7ECEED7D95C0E3906D6D18AF9960A58CD179ED8849306CCF261081190D`

Run once from the repository root in the configured owner terminal after
confirming free quota for two requests.

```powershell
& .\Run-API-01-Stage3-LiveTest.ps1 -KomoriOnly -ConfirmFreeQuota
```

All six presence checks and key distinctness remain required. Only Komori
initializes offline. After preflight, two independent gemini-3.1-flash-lite
samples run even if the first returns FAIL. The console reports both results
and a combined PASS only for two passes. Do not rerun after interruption.

PowerShell parser passed. A source-matched harness passed nine synthetic pairs,
four valid binding cases and two conflict checks. Network-blocked Python tests
passed offline initialization and mocked 200, 429 and 503 responses with one
transport call per generation. The full script was not executed. This process
lacked the six owner variables. Zero live calls were sent during preparation.

The following MAIN review and its hash describe the earlier version.

## Owner-authorized MAIN-only run — PASS

2026-12-19 · The owner reported all six environment checks TRUE, offline
initialization PASS, MAIN (Frank) PASS and KOMORI SKIPPED MAIN-only.
The owner ran `-MainOnly` once. No retry was authorized or performed.
This confirms MAIN connectivity for that run only. KOMORI remains untested.
No additional requests were sent when recording the result.
See the [Stage 3 task tracker](../API-01/API-01-stage-3-live-test-report.md).

## Pre-run review — historical record

No live calls were made. The older owner instructions describe dual mode.
For the separately authorized MAIN-only run, use the original PowerShell 5.1
session at the repository root after verifying free quota and script permission.
Run once only.

```powershell
& .\Run-API-01-Stage3-LiveTest.ps1 -MainOnly -ConfirmFreeQuota
```

All six presence checks and the distinct-key check remain required. MAIN-only
initializes Frank and Miru offline using MAIN and skips Komori initialization
and generation. With no quota switch the runner stops after offline checks.
After the live gate opens, MAIN makes one attempt. Expect KOMORI SKIPPED
MAIN-only even if MAIN fails. Do not retry on failure or interruption.
Omitting -MainOnly retains the dual-mode gate and is outside MAIN-only approval.

Runner SHA-256: `99FC766D65B343DF3D9EA385DC511856CFA83E27314A92061E276AAB1AAE1050`.

| Synthetic MAIN outcome | MAIN-only calls | Default calls |
|---|---|---|
| PASS | MAIN | MAIN then KOMORI |
| FAIL | MAIN | MAIN |
| BLOCKED | MAIN | MAIN |

PowerShell 5.1 syntax passed. All six call traces passed using an isolated,
source-matched copy of the sequencing function with a fake callback. A parameter
binding harness accepted three valid combinations and rejected five invalid
ones. The built-in `-SelfTest` mode is exclusive and runs before credential
checks. Restricted policy remained unchanged. The full script was not executed.

The embedded Python probe passed 23/23 synthetic cases with the network blocked,
including MAIN-only offline initialization with a deliberately malformed but
present synthetic Komori key. Each simulated generation used exactly one mock
transport call. All four existing backend Gemini regressions passed.

## Previous diagnostic revision

Only [the owner runner](../../Run-API-01-Stage3-LiveTest.ps1) and this report changed.
The previous plan and diagnosis remain historical records. The runner now asks
for exactly OK without punctuation, formatting or other text. Only a case-sensitive
match after trimming surrounding whitespace passes. The model remains
`gemini-3.1-flash-lite`. No production chat behavior changed.

| Fixed output | Evidence |
|---|---|
| FAIL missing candidates | A response object has no first candidate. |
| FAIL empty response | No response object, missing first-candidate content or parts, or empty/whitespace text. |
| FAIL non-text response | Parts exist but the SDK returns no visible text, including thought-only parts. |
| FAIL text mismatch | Visible trimmed text differs from OK. |
| FAIL API-reported error | The SDK generation method raised APIError. |

The backend normally groups API errors with access or transport failures. A
temporary observer around the SDK method in the probe child records only whether
APIError occurred and rethrows it to the unchanged backend helper. It delegates
once and is removed when the call exits. Other errors retain their existing safe
labels. Only fixed classifications pass the PowerShell allowlist. No response
text, request details, HTTP codes, keys or exception messages are reported.
The earlier MAIN failure cannot be classified retrospectively.

## Verification

- Windows PowerShell 5.1 parser passed. Static checks confirmed the offline,
  quota-confirmation and MAIN gates, one invocation per mode and matching labels.
  Execution policy remained Restricted. The complete PowerShell wrapper was not run.
- **22/22 synthetic cases passed** using the embedded Python probe and mocked
  HTTP transport with external network access blocked. Four prerequisite cases
  made zero transport calls. Each of the other 18 made exactly one mock call.
- Cases covered offline success, missing/duplicate keys, invalid SDK input,
  exact, padded and split OK, punctuation, wrong case, sensitive-looking fixture
  text, empty and whitespace text, absent content or parts, missing and empty
  candidate lists, thought-only and function-call parts, simulated 403, 429,
  503 and transport failure. Output matched only the expected fixed labels.
- **4/4 backend Gemini tests passed** after restoring the test harness logging
  level. Two log assertions initially failed because the harness reused the
  probe's logging-disabled interpreter. The owner runner uses separate Python
  processes. No backend fix was needed.

No live requests, credential changes, service starts, Worker deployments or
production changes. Obtain separate approval before any live run. A non-PASS
MAIN result still blocks KOMORI. Do not retry automatically.
