@echo off
rem Starts the ASSEMBLE site at http://localhost:5173/ and opens it in your browser.
rem Keep this window open while you use the site. Close it (or press Ctrl+C) to stop.
cd /d "%~dp0"
set PORT=5173

rem Already running? Just open the browser.
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort %PORT% -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if %errorlevel%==0 (
  echo Site is already running. Opening http://localhost:%PORT%/
  start "" http://localhost:%PORT%/
  exit /b 0
)

rem Clear the "downloaded from the internet" mark so Windows doesn't block the files.
powershell -NoProfile -Command "Get-ChildItem -LiteralPath '%~dp0' -File | Unblock-File" >nul 2>&1

rem Open the browser a moment after the server starts.
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep 2; Start-Process 'http://localhost:%PORT%/'"

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port %PORT%
if errorlevel 1 (
  echo.
  echo The PowerShell server could not start. Trying Python instead...
  where python >nul 2>&1 && python -m http.server %PORT% --bind 127.0.0.1
)
pause
