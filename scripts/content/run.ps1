[CmdletBinding()]
param(
    [switch]$Once
)

$ErrorActionPreference = 'Stop'
$repoRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$logPath = Join-Path $PSScriptRoot 'run.log'
$transcriptStarted = $false

try {
    Start-Transcript -Path $logPath -Append | Out-Null
    $transcriptStarted = $true
    Push-Location $repoRoot
    try {
        $nodeArgs = @('scripts/content/run.mjs')
        if ($Once) { $nodeArgs += '--once' }
        & node @nodeArgs
        $runnerExitCode = $LASTEXITCODE
    }
    finally {
        Pop-Location
    }
}
catch {
    Write-Error $_
    $runnerExitCode = 1
}
finally {
    if ($transcriptStarted) { Stop-Transcript | Out-Null }
}

exit $runnerExitCode
