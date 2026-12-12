[CmdletBinding()]
param([switch]$Push)
$ErrorActionPreference = 'Stop'
$repoUrl = 'https://github.com/xrizonx/eve-idle-offline.git'
$expectedParent = 'c474ded02c248241b04923eaf83e4a41ea55b870'
$zip = Join-Path $PSScriptRoot 'EvE-Idle-v0.3G-dev146.zip'
$checksum = "$zip.sha256"
$goal = Join-Path $PSScriptRoot 'goal-dev146.md'
$handover = Join-Path $PSScriptRoot 'AGENT-HANDOVER-dev146.md'
$releaseNote = Join-Path $PSScriptRoot 'DEV146-PUBLICATION-STATUS.md'
function Invoke-Git {
    param([Parameter(ValueFromRemainingArguments=$true)][string[]]$GitArgs)
    $output = & git @GitArgs
    if ($LASTEXITCODE -ne 0) { throw "git $($GitArgs -join ' ') failed (exit $LASTEXITCODE)" }
    return $output
}
foreach ($file in @($zip,$checksum,$goal,$handover,$releaseNote)) {
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw "Required publisher input missing: $file" }
}
$expectedHash = ((Get-Content -LiteralPath $checksum -Raw).Trim() -split '\s+')[0].ToLowerInvariant()
$actualHash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualHash -ne $expectedHash) { throw "Source ZIP SHA-256 mismatch. Expected $expectedHash; got $actualHash." }
$stage = Join-Path ([IO.Path]::GetTempPath()) ('eve-idle-dev146-publish-' + [guid]::NewGuid().ToString('N'))
$checkout = Join-Path $stage 'repo'
New-Item -ItemType Directory -Path $stage | Out-Null
try {
    Expand-Archive -LiteralPath $zip -DestinationPath (Join-Path $stage 'build')
    $build = Join-Path $stage 'build\EvE-Idle'
    if (-not (Test-Path (Join-Path $build 'RELEASE-MANIFEST.json'))) { throw 'Release manifest missing from source archive.' }
    Push-Location $build
    try { & node .\Release-Integrity.js; if ($LASTEXITCODE -ne 0) { throw 'Extracted package integrity verification failed.' } }
    finally { Pop-Location }
    Invoke-Git clone --branch main --single-branch $repoUrl $checkout | Out-Null
    Push-Location $checkout
    try {
        $head = (Invoke-Git rev-parse HEAD).Trim()
        $parent = ((Invoke-Git show -s --format=%P HEAD) -join '').Trim()
        if ($parent -ne $expectedParent) { throw "Unexpected publisher baseline. Expected parent $expectedParent; found HEAD=$head parent=$parent. Reconcile manually; no push performed." }
        if (Test-Path '.github\workflows') { throw 'Workflow directory exists; refusing to introduce or alter hosted CI/CD.' }
        $manifest = Get-Content -LiteralPath (Join-Path $build 'RELEASE-MANIFEST.json') -Raw | ConvertFrom-Json
        $paths = @($manifest.files | ForEach-Object { $_.path }) + @('RELEASE-MANIFEST.json')
        foreach ($relative in $paths) {
            $from = Join-Path $build $relative
            if (-not (Test-Path -LiteralPath $from -PathType Leaf)) { throw "Manifest file missing: $relative" }
            $to = Join-Path $checkout $relative
            New-Item -ItemType Directory -Path (Split-Path $to) -Force | Out-Null
            Copy-Item -LiteralPath $from -Destination $to -Force
        }
        Copy-Item -LiteralPath $goal -Destination (Join-Path $checkout 'goal.md') -Force
        New-Item -ItemType Directory -Path (Join-Path $checkout 'docs') -Force | Out-Null
        Copy-Item -LiteralPath $handover -Destination (Join-Path $checkout 'docs\AGENT-HANDOVER-dev146.md') -Force
        Copy-Item -LiteralPath $releaseNote -Destination (Join-Path $checkout 'docs\DEV146-PUBLICATION-STATUS.md') -Force
        & node .\Release-Integrity.js
        if ($LASTEXITCODE -ne 0) { throw 'Repository checkout integrity verification failed.' }
        Invoke-Git add -- $paths 'goal.md' 'docs/AGENT-HANDOVER-dev146.md' 'docs/DEV146-PUBLICATION-STATUS.md' | Out-Null
        foreach ($relative in $paths) {
            $localHash = (Invoke-Git hash-object --no-filters -- (Join-Path $build $relative)).Trim()
            $stagedHash = (Invoke-Git rev-parse ":$relative").Trim()
            if ($localHash -ne $stagedHash) { throw "Staged source differs from package: $relative" }
        }
        Invoke-Git -c core.whitespace=cr-at-eol diff --cached --check | Out-Null
        Invoke-Git diff --cached --stat
        if ($Push) {
            Invoke-Git config user.name 'EvE-Idle Release Publisher' | Out-Null
            Invoke-Git config user.email '77004528+xrizonx@users.noreply.github.com' | Out-Null
            Invoke-Git commit -m 'Publish EvE-Idle v0.3G-dev146 verified source and handover' | Out-Null
            Invoke-Git push origin HEAD:main | Out-Null
            $published = (Invoke-Git rev-parse HEAD).Trim()
            $remoteLine = ((Invoke-Git ls-remote origin refs/heads/main) -join '').Trim()
            $remote = ($remoteLine -split '\s+')[0]
            if ($remote -ne $published) { throw "Remote verification failed. Local=$published Remote=$remote" }
            Write-Host "SUCCESS: dev146 source published and remote main verified at $published"
        } else { Write-Host 'PREVIEW ONLY: source and handover staged and verified. Re-run with -Push to publish.' }
    } finally { Pop-Location }
} finally { if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force } }
