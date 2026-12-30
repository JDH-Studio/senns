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
        # Wait out a ChatGPT usage limit and carry on, unless a STOP file exists.
        $work = Join-Path $repoRoot "..\Senns-codex-work"
        while (-not $Once -and -not (Test-Path (Join-Path $work "STOP")) -and ((Get-Content (Join-Path $work "STATUS.md") -Tail 4) -match "usage limit")) {
            Start-Sleep -Seconds 3600
            if (Test-Path (Join-Path $work "STOP")) { break }
            & node @nodeArgs
        }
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
