$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) {
    Write-Host 'Install Node.js 22 or newer before going offline: https://nodejs.org/' -ForegroundColor Yellow
    Read-Host 'Press Enter to exit'
    exit 1
}
node.exe -e "if(Number(process.versions.node.split('.')[0]) < 22) process.exit(1)"
if ($LASTEXITCODE -ne 0) { Write-Host 'Node.js 22 or newer is required.' -ForegroundColor Yellow; exit 1 }
if (-not $env:PORT) { $env:PORT = '8787' }
Write-Host "Open http://127.0.0.1:$($env:PORT) in your browser. Ctrl+C saves and stops."
node.exe server.js

exit $LASTEXITCODE
