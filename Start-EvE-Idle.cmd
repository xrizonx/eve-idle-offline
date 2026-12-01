@echo off
title EvE-Idle
cd /d "%~dp0"
where node.exe >nul 2>&1 || (echo Node.js 22 or newer must be installed first. & pause & exit /b 1)
node.exe -e "if(Number(process.versions.node.split('.')[0]) < 22) process.exit(1)"
if errorlevel 1 (echo Node.js 22 or newer is required. & pause & exit /b 1)
if not defined PORT set PORT=8787
echo Open http://127.0.0.1:%PORT% in your browser.
node.exe server.js
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" echo Server exited with error %RESULT%.
pause
exit /b %RESULT%
