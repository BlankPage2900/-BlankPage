> Historical snapshot of `Run-API-01-Stage3-LiveTest.md` · Record date Unknown

# API-01 Stage 3 owner instructions

Use the **original Windows PowerShell 5.1 terminal** with all six variables already set. Run from the repository root with tracing and transcripts off. If script execution is restricted, stop and use an approved session. Do not bypass policy, paste keys, or repeat Bootstrap.

1. Confirm both Google projects allow Gemini Developer API generation with `gemini-3.1-flash-lite` and have sufficient free quota without billing risk. The switch below records your confirmation for this invocation only. It does not check provider quotas.
2. Run **once** in that terminal.

   ```powershell
   & .\Run-API-01-Stage3-LiveTest.ps1 -ConfirmFreeQuota
   ```

3. Keep only the Boolean checks and the final Offline, MAIN and KOMORI status lines. Results stay in the terminal. No report file is written.

Missing variables, identical keys or offline SDK failure block all live calls. Without the switch only the offline check runs. After offline PASS, MAIN runs once. Only MAIN PASS permits one KOMORI call. Miru is checked offline only. Each live test expects exactly `OK` after trimming. Only the SDK uses the selected credential to authenticate to Google.

Stop on FAIL, BLOCKED, interruption or missing output. Do not retry automatically. A failed or interrupted call may already have reached Google. Do not share logs, keys, headers or screenshots. A dual PASS verifies provider connectivity only.
