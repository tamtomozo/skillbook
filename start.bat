@echo off
rem Double-click to play. Saves are kept per address, so always use port 5173.
setlocal
title skillbook
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install it from https://nodejs.org/ and try again.
  pause
  exit /b 1
)

if not exist "node_modules\vite\package.json" (
  echo Installing packages...
  call npm ci
  if errorlevel 1 (
    echo npm ci failed.
    pause
    exit /b 1
  )
)

rem Already running: just open the browser.
curl -s -m 3 http://localhost:5173/src/requests.ts 2>nul | findstr /c:"REQUEST_NPC_NAME" >nul
if not errorlevel 1 (
  start "" http://localhost:5173/
  exit /b 0
)

echo Close this window to stop the game server.
call npm run dev -- --open
if errorlevel 1 (
  echo.
  echo Could not start. Port 5173 may be used by another program.
  pause
)
