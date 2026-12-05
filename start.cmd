@echo off
rem Starts ScamShield. Double-click this file, or run "start.cmd" (or ".\start.cmd" in PowerShell).
rem Works even if this terminal was opened before Node.js was installed.
cd /d "%~dp0"
where node >nul 2>nul || set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>nul || (echo Node.js not found. Install the LTS version from https://nodejs.org & pause & exit /b 1)
node server.js
pause
