@echo off
if exist "%~dp0Desktop\NectraForma.exe" (
  start "" "%~dp0Desktop\NectraForma.exe"
) else (
  start "" "%~dp0index.html"
)
