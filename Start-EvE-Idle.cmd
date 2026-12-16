@echo off
setlocal
cd /d "%~dp0"
title EvE-Offline-IDLEL3S - Account Server
where node.exe >nul 2>&1 || (echo Install Node.js 22.13 or newer first. & pause & exit /b 1)
node.exe -e "require('node:sqlite')" >nul 2>&1
if errorlevel 1 (echo Node.js 22.13 or newer with SQLite is required. & pause & exit /b 1)
if "%~1"=="" goto lan
if /i "%~1"=="--lan" goto lan
if /i "%~1"=="--local" goto local
echo Usage: Start-EvE-Idle.cmd [--lan ^| --local]
exit /b 1
:lan
node.exe Account-Gateway.js --lan
goto done
:local
node.exe Account-Gateway.js
goto done
:done
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" echo Server exited with error %RESULT%.
pause
exit /b %RESULT%
