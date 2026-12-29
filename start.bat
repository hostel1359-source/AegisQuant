@echo off
title AegisQuant
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org and run this again.
  pause
  exit /b 1
)

if not exist node_modules call npm install

rem Opens the page once the servers have had a few seconds to start
start "" /min cmd /c "ping -n 7 127.0.0.1 >nul & start http://127.0.0.1:5173"

call npm run dev
pause
