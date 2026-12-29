@echo off
if not exist "%~dp0index.html" (
  echo Application files missing. Extract the entire ZIP and try again.
  pause
  exit /b 1
)
start "" "%~dp0index.html"
