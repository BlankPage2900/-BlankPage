# Windows PowerShell 5.1. Run in the owner's existing backend session.
[CmdletBinding(DefaultParameterSetName='Probe', PositionalBinding=$false)]
param(
    [Parameter(ParameterSetName='Probe')][Parameter(ParameterSetName='Pair')][switch]$ConfirmFreeQuota,
    [Parameter(ParameterSetName='Pair')][switch]$KomoriOnly,
    [Parameter(ParameterSetName='Probe')][switch]$MainOnly,
    [Parameter(ParameterSetName='Test', Mandatory=$true)][switch]$SelfTest
)

$ErrorActionPreference = 'Stop'
if ($PSBoundParameters.ContainsKey('KomoriOnly') -and -not $KomoriOnly) {
    throw 'Explicit false is not accepted for KomoriOnly.'
}
if ($PSBoundParameters.ContainsKey('MainOnly') -and -not $MainOnly) {
    throw 'Omit -MainOnly for default mode. Explicit false is not accepted.'
}

function Invoke-KomoriPair {
    param([scriptblock]$ProbeCall)
    # Both samples are scheduled in advance, independent of the first verdict.
    $first = & $ProbeCall 'KOMORI'
    $second = & $ProbeCall 'KOMORI'
    $overall = if ($first -ceq 'PASS' -and $second -ceq 'PASS') { 'PASS' } else { 'FAIL' }
    return "1=$first | 2=$second | Overall=$overall"
}

function Invoke-Stage3Sequence {
    param([bool]$OnlyMain, [scriptblock]$ProbeCall)
    $result = [ordered]@{ MAIN = (& $ProbeCall 'MAIN'); KOMORI = 'BLOCKED MAIN did not pass' }
    if ($OnlyMain) {
        $result.KOMORI = 'SKIPPED MAIN-only'
    } elseif ($result.MAIN -ceq 'PASS') {
        $result.KOMORI = & $ProbeCall 'KOMORI'
    }
    return $result
}

if ($PSCmdlet.ParameterSetName -eq 'Test') {
    if (-not $SelfTest) { throw 'Invalid self-test switch.' }
    foreach ($only in @($true, $false)) {
        foreach ($outcome in @('PASS', 'FAIL text mismatch', 'BLOCKED missing credential')) {
            $calls = [Collections.Generic.List[string]]::new()
            $actual = Invoke-Stage3Sequence $only {
                param($agent)
                $calls.Add($agent)
                if ($agent -eq 'MAIN') { return $outcome }
                return 'PASS'
            }
            $expected = if (-not $only -and $outcome -ceq 'PASS') { 'MAIN,KOMORI' } else { 'MAIN' }
            if (($calls -join ',') -cne $expected -or $actual.MAIN -cne $outcome) {
                throw 'FAIL synthetic sequence'
            }
        }
    }
    foreach ($firstResult in @('PASS','FAIL text mismatch')) {
        foreach ($secondResult in @('PASS','FAIL API-reported error')) {
            $calls.Clear()
            $summary = Invoke-KomoriPair {
                param($agent)
                $calls.Add($agent)
                if ($calls.Count -eq 1) { return $firstResult }
                return $secondResult
            }
            $expected = if ($firstResult -eq 'PASS' -and $secondResult -eq 'PASS') { 'PASS' } else { 'FAIL' }
            if (($calls -join ',') -cne 'KOMORI,KOMORI' -or
                $summary -cne "1=$firstResult | 2=$secondResult | Overall=$expected") {
                throw 'FAIL synthetic KOMORI pair'
            }
        }
    }
    Write-Output 'PASS 10 synthetic sequences'
    return
}

$backend = Join-Path $PSScriptRoot 'BlankPage-Web\backend'
$python = 'C:\Users\evant\AppData\Local\Programs\Python\Python312\python.exe'

# Stage 3 probe with fixed, content-free response diagnostics.
$probe = @'
import os, sys, logging, contextlib
logging.disable(logging.CRITICAL)
mode = sys.argv[2]
def guard(event, args):
    if mode.startswith('offline') and event in ('socket.connect','socket.getaddrinfo','socket.sendto'):
        raise PermissionError('offline')
sys.addaudithook(guard)
for name in ('GATEWAY_SECRET','GOOGLE_API_KEY','GEMINI_API_KEY','SSLKEYLOGFILE'):
    os.environ.pop(name, None)
sys.path.insert(0, sys.argv[1])
def classify(reply):
    if reply is None:
        return 'FAIL empty response'
    if not reply.candidates:
        return 'FAIL missing candidates'
    content = reply.candidates[0].content
    if not content or not content.parts:
        return 'FAIL empty response'
    text = reply.text
    if text is None:
        return 'FAIL non-text response'
    if not text.strip():
        return 'FAIL empty response'
    return 'PASS' if text.strip() == 'OK' else 'FAIL text mismatch'

def run():
    from blankpage_shared import gemini as g
    main, komori = 'GEMINI_API_KEY_MAIN', 'GEMINI_API_KEY_KOMORI'
    if not all(os.environ.get(k, '').strip() for k in (main, komori)):
        return 'BLOCKED missing credential'
    if os.environ[main] == os.environ[komori]:
        return 'BLOCKED duplicate credentials'
    agents = {'MAIN': g.Agent.FRANK, 'KOMORI': g.Agent.KOMORI}
    try:
        if mode in ('offline', 'offline-main', 'offline-komori'):
            checks = (g.Agent.KOMORI,) if mode == 'offline-komori' else (g.Agent.FRANK, g.Agent.MIRU)
            if mode == 'offline':
                checks += (g.Agent.KOMORI,)
            for agent in checks:
                g.check_configuration(agent)
            return 'PASS'
        if mode not in agents:
            return 'BLOCKED invalid mode'
        # The helper sanitizes API and transport exceptions into shared classes.
        # Observe only the exception type in this single-use child process.
        from google.genai import errors, models
        from unittest.mock import patch
        generate = models.Models.generate_content
        api_error = False
        def observed(client, *args, **kwargs):
            nonlocal api_error
            try:
                return generate(client, *args, **kwargs)
            except errors.APIError:
                api_error = True
                raise
        try:
            with patch.object(models.Models, 'generate_content', new=observed):
                reply = g.generate_content(agents[mode], model='gemini-3.1-flash-lite',
                    contents='Return exactly OK without punctuation, formatting or any other text.',
                    character='Synthetic connectivity check.')
        except (g.GeminiConfigurationError, g.GeminiRequestError):
            if api_error:
                return 'FAIL API-reported error'
            raise
        return classify(reply)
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

function Invoke-BlankPageStage3Probe {
    param([ValidateSet('offline','offline-main','offline-komori','MAIN','KOMORI')][string]$Mode)

    try {
        $lines = @($probe | & $python -I -B - $backend $Mode 2>$null)
        $code = $LASTEXITCODE
        if ($lines.Count -eq 1) {
            if ($code -eq 0 -and $lines[0] -ceq 'PASS') { return 'PASS' }
            if ($code -eq 1) {
                foreach ($safe in @(
                    'BLOCKED missing credential', 'BLOCKED duplicate credentials',
                    'BLOCKED invalid mode', 'FAIL empty response', 'FAIL missing candidates',
                    'FAIL non-text response', 'FAIL text mismatch', 'FAIL API-reported error',
                    'FAIL configuration or access', 'FAIL provider or transport',
                    'FAIL local or SDK error'
                )) {
                    if ($lines[0] -ceq $safe) { return $safe }
                }
            }
        }
    } catch {
        # Never relay native stderr, exception details or unexpected stdout.
    }
    return 'FAIL unconfirmed execution'
}

$offline = 'BLOCKED prerequisites'
$main = 'BLOCKED offline check'
$komori = 'BLOCKED MAIN did not pass'
if ($KomoriOnly) {
    $main = 'SKIPPED KOMORI-only'
    $komori = 'BLOCKED preflight'
}
try {
    $ready = $true
    foreach ($name in @(
        'GEMINI_API_KEY_MAIN', 'GEMINI_API_KEY_KOMORI', 'GATEWAY_SECRET',
        'BLANKPAGE_DATA_ROOT', 'BLANKPAGE_PUBLIC_ORIGIN', 'BLANKPAGE_ENABLE_CHAT'
    )) {
        $present = -not [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name, 'Process'))
        Write-Output "$name=$present"
        if (-not $present) { $ready = $false }
    }
    if (-not $ready) { return }
    if (-not (Test-Path -LiteralPath $python -PathType Leaf) -or
        -not (Test-Path -LiteralPath (Join-Path $backend 'blankpage_shared\gemini.py') -PathType Leaf)) {
        $offline = 'BLOCKED runtime unavailable'
        return
    }
    $offlineMode = if ($KomoriOnly) { 'offline-komori' } elseif ($MainOnly) { 'offline-main' } else { 'offline' }
    $offline = Invoke-BlankPageStage3Probe -Mode $offlineMode
    if ($offline -cne 'PASS') { return }
    if (-not $ConfirmFreeQuota) {
        if ($KomoriOnly) { $komori = 'BLOCKED quota not confirmed' }
        else { $main = 'BLOCKED quota not confirmed' }
        return
    }
    if ($KomoriOnly) {
        $komori = 'FAIL unconfirmed execution'
        $komori = Invoke-KomoriPair {
            param($agent)
            Invoke-BlankPageStage3Probe -Mode $agent
        }
        return
    }
    $results = Invoke-Stage3Sequence $MainOnly.IsPresent {
        param($agent)
        Invoke-BlankPageStage3Probe -Mode $agent
    }
    $main = $results.MAIN
    $komori = $results.KOMORI
} catch {
    Write-Output 'FAIL local preflight or execution'
} finally {
    Write-Output "Offline $offline"
    Write-Output "MAIN (Frank) $main"
    Write-Output "KOMORI $komori"
}
