@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js not found. Install Node.js 26 and retry. & pause & exit /b 1)
if "%~1"=="" (
  node "%~dp0Import-Official-Art.js" --report=art-coverage.json --log=artwork-import.log
) else (
  node "%~dp0Import-Official-Art.js" %*
)
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" echo Some artwork is missing or unavailable. Existing valid cache is preserved.
echo Restart EvE-Offline-IDLEL3S after importing artwork.
if "%~1"=="" pause
exit /b %RESULT%
