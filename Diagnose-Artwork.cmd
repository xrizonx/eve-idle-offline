@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js not found. Install Node.js and retry. & pause & exit /b 1)
node "%~dp0Diagnose-Artwork.js" %*
set "RESULT=%ERRORLEVEL%"
echo Reports are in the new art-diagnostics-* folder beside this launcher.
if not "%RESULT%"=="0" echo Artwork issues detected. Send the report folder for review.
if "%~1"=="" pause
exit /b %RESULT%
