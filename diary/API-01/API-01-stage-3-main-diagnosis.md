> Historical snapshot of `API-01-stage-3-main-diagnosis.md` · Record date Unknown

# BlankPage API-01 Stage 3 — MAIN diagnosis

**MAIN failed exact-text validation. The SDK returned normally. The specific response content and HTTP status are unknown.** KOMORI was blocked by the MAIN gate. No call was made during this diagnosis.

## Evidence from the owner run

The owner reported six presence checks true, offline PASS, MAIN FAIL unexpected reply, KOMORI BLOCKED and no retries. The [earlier report](../API-01/API-01-stage-3-live-test-report.md) describes a different process that stopped before sending requests. It provides no response evidence for this run.

[Run-API-01-Stage3-LiveTest.ps1, lines 35–41](../../Run-API-01-Stage3-LiveTest.ps1#L35-L41) has exactly one branch that emits this result.

```python
return 'PASS' if (reply.text or '').strip() == 'OK' else 'FAIL unexpected reply'
```

The call returned an object, the text accessor completed, and the trimmed result did not equal the two uppercase characters. Surrounding whitespace alone cannot explain the failure. A trailing period, different case or extra text would fail. These are examples only. The period immediately after OK in the instruction makes punctuation a plausible ambiguity.

| Question | Finding |
|---|---|
| Did the SDK call return? | Yes. The [helper](../../BlankPage-Web/backend/blankpage_shared/gemini.py#L76-L106) returned through its success path. |
| Did the SDK report an API error? | No. Recognized access/configuration and provider/transport failures have separate labels. An exception reading text would produce a local/SDK error. No HTTP code was retained, so do not record HTTP 200. |
| Was the reply empty, non-text or different text? | Undetermined. All three can reach this branch. No candidate count, text-presence flag, finish reason or prompt-block status was recorded. |
| Why did KOMORI stop? | [Lines 101–103](../../Run-API-01-Stage3-LiveTest.ps1#L101-L103) require MAIN PASS. KOMORI availability remains untested. |

The [runner](../../Run-API-01-Stage3-LiveTest.ps1#L10-L48) disables logging, discards SDK output and prints only a fixed status. PowerShell also filters results and discards stderr. No separate sanitized response log for this run was found in the project, web or backend root. Raw responses, credentials and private terminal history were not inspected.

## Model and parsing

The requested model `gemini-3.1-flash-lite` matches [backend/api/chat.py:16](../../BlankPage-Web/backend/api/chat.py#L16) and the [Google model documentation](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite). No model incompatibility was identified. The backend chat handler requires nonempty text at lines 67–69. The probe adds a stricter exact-token requirement.

Installed google-genai 1.75.0, google/genai/types.py lines 7960–8000 and 8032 onward, reads only the first candidate and concatenates non-thought text parts. Missing candidates, content, parts or visible text can yield None. Empty text and whitespace also become an empty string in this probe. This does not establish malformed output or a safety block. The installed HTTP client checks API errors via raise_for_response before returning through the ordinary path.

## Smallest proposed change — review required

Change only the test runner and its matching plan. Keep the exact PASS condition, model, one-attempt setting, credential mapping and KOMORI gate.

1. Make the synthetic instruction unambiguous, for example `Return exactly the two uppercase letters OK without punctuation or formatting`.
2. Split the failure into fixed labels for no candidates, no visible text, empty or whitespace-only text, and nonempty text mismatch. Add each label to the PowerShell allowlist at lines 60–67. Otherwise PowerShell will replace it with an unconfirmed-execution error. Report a block or finish reason only when available as an allowlisted enum. Never emit text, object dumps, headers or raw exceptions.
3. Before any separately approved live run, use offline fixtures for exact OK, padded OK, punctuation, different case, empty text, missing candidates and thought-only parts. Verify only the first two pass and that each failure still blocks KOMORI. Do not accept arbitrary text as PASS.

No changes to the backend, credentials, gateway, Worker or production configuration are indicated by this evidence. No retry is authorized by this report.
