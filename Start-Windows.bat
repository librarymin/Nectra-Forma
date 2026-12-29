@echo off
setlocal
if not exist "%~dp0Desktop\NectraForma.exe" (
  echo Windows executable is not included in this package.
  echo Use Start-Browser.bat or download the Win64 Portable release.
  pause
  exit /b 1
)
start "" "%~dp0Desktop\NectraForma.exe"
