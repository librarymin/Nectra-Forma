@echo off
setlocal
if "%~1"=="" (
  echo Drag an audio file onto this batch file.
  pause
  exit /b 1
)
if not exist "%~dp0AI\.venv\Scripts\python.exe" (
  echo Run Setup-AI-Windows.bat first.
  pause
  exit /b 1
)
"%~dp0AI\.venv\Scripts\python.exe" "%~dp0AI\separate.py" "%~1" --output "%~dp0Stems" --device auto
if errorlevel 1 (
  echo Separation failed. Inspect the error above.
  pause
  exit /b 1
)
pause
