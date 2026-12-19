# Run with & in a dedicated owner terminal. No service or provider call is started.
$ErrorActionPreference = 'Stop'
$backend = Join-Path $PSScriptRoot 'backend'
$settings = [ordered]@{
    BLANKPAGE_DATA_ROOT = 'C:\Users\evant\AppData\Local\BlankPage\V0-Production'
    BLANKPAGE_PUBLIC_ORIGIN = 'https://blankpage-web.onrender.com'
    BLANKPAGE_ENABLE_CHAT = '1'
}
$names = 'GEMINI_API_KEY_MAIN', 'GEMINI_API_KEY_KOMORI'
$gatewayFile = 'C:\Users\evant\AppData\Local\BlankPage\Gateway-V0\gateway-secret.dpapi'
$previous = @{}
$passed = $false
$stage = 'Prerequisites'

# Only the static checker and backend path go on the Python command line.
# Return status codes only. The gateway factory owns gateway format validation.
$check = @'
import os, sys
def offline(event, args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.bind', 'socket.sendto'):
        raise PermissionError('offline')
sys.addaudithook(offline)
sys.path.insert(0, sys.argv[1])
try:
    from gateway import create_app
    from api.chat import available
    from blankpage_shared.gemini import Agent, check_configuration
    if not callable(create_app()):
        sys.exit(2)
except Exception:
    sys.exit(2)
if not available():
    sys.exit(3)
for agent, code in [(Agent.FRANK, 4), (Agent.MIRU, 5), (Agent.KOMORI, 6)]:
    try:
        check_configuration(agent)
    except Exception:
        sys.exit(code)
'@

try {
    $python = (Get-Command python.exe -CommandType Application | Select-Object -First 1).Source
    if (-not $python -or -not (Test-Path -LiteralPath $settings.BLANKPAGE_DATA_ROOT -PathType Container)) {
        Write-Output 'Prerequisites BLOCKED'
        return
    }
    $stage = 'GatewayDPAPI'
    if (-not (Test-Path -LiteralPath $gatewayFile -PathType Leaf)) {
        Write-Output 'GatewayDPAPI BLOCKED'
        return
    }
    Add-Type -AssemblyName System.Security
    foreach ($name in $names) {
        $stage = $name
        $secure = Read-Host -Prompt $name -AsSecureString
        if ($null -eq $secure) { throw 'Cancelled' }
        try {
            if ($secure.Length -eq 0) { throw 'Empty input' }
            $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
            [Environment]::SetEnvironmentVariable(
                $name, [Net.NetworkCredential]::new('', $secure).Password, 'Process'
            )
        } finally {
            $secure.Dispose()
            $secure = $null
        }
        if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name, 'Process'))) {
            throw 'Missing input'
        }
        if ($name -eq 'GEMINI_API_KEY_KOMORI') {
            $stage = 'DistinctKeys'
            if ([string]::Equals($env:GEMINI_API_KEY_MAIN, $env:GEMINI_API_KEY_KOMORI, [StringComparison]::Ordinal)) {
                throw 'Duplicate keys'
            }
        }
    }
    $stage = 'GatewayDPAPI'
    $gatewayBytes = [Security.Cryptography.ProtectedData]::Unprotect(
        [IO.File]::ReadAllBytes($gatewayFile), $null,
        [Security.Cryptography.DataProtectionScope]::CurrentUser
    )
    try {
        # Reject embedded NULs before Windows can truncate the environment value.
        if ($gatewayBytes.Length -ne 64 -or $gatewayBytes -contains 0) { throw 'Invalid gateway data' }
        $previous['GATEWAY_SECRET'] = [Environment]::GetEnvironmentVariable('GATEWAY_SECRET', 'Process')
        [Environment]::SetEnvironmentVariable(
            'GATEWAY_SECRET', [Text.Encoding]::ASCII.GetString($gatewayBytes), 'Process'
        )
    } finally {
        [Array]::Clear($gatewayBytes, 0, $gatewayBytes.Length)
        $gatewayBytes = $null
    }
    $stage = 'BackendSettings'
    foreach ($name in $settings.Keys) {
        $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
        [Environment]::SetEnvironmentVariable($name, $settings[$name], 'Process')
    }
    $stage = 'OfflineCheck'
    & $python -I -B -c $check $backend *> $null
    $code = $LASTEXITCODE
    if ($code -ne 0) {
        $stage = switch ($code) {
            2 { 'GatewayFactory' }
            3 { 'ChatConfiguration' }
            4 { 'FrankSDK' }
            5 { 'MiruSDK' }
            6 { 'KomoriSDK' }
            default { 'OfflineCheck' }
        }
        throw 'Initialization failed'
    }
    $passed = $true
    Write-Output 'CredentialsConfigured=True' 'DistinctKeys=True' 'GatewayFormat=True'
    Write-Output 'StorageRoot=True' 'PublicOrigin=True' 'ChatEnabled=True'
    Write-Output 'FrankSDK=True' 'MiruSDK=True' 'KomoriSDK=True' 'GatewayFactory=True'
    Write-Output 'LiveRequests=False' 'OfflineCheck PASS'
} catch {
    Write-Output "$stage FAIL"
} finally {
    if (-not $passed) {
        foreach ($name in $previous.Keys) {
            [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process')
        }
    }
    $previous.Clear()
}
