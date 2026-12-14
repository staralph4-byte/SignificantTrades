@echo off
rem Serve the built app on this laptop and open it in the browser.
rem Needs Python (the "py" launcher). Close the server window to stop it.
cd /d "%~dp0"

if not exist "dist\index.html" (
  echo No dist\index.html found. Run "npm run build" first.
  pause
  exit /b 1
)

set "SERVER=python -m http.server 8787 --bind 127.0.0.1 --directory dist"
where py >nul 2>nul && set "SERVER=py -m http.server 8787 --bind 127.0.0.1 --directory dist"

start "SignificantTrades server" cmd /k %SERVER%
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:8787/
