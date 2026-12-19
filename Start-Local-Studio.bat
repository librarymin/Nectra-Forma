@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if not errorlevel 1 (
  py -3 "%~dp0local_studio.py" %*
  goto done
)
where python >nul 2>&1
if errorlevel 1 (
  echo Python 3 is required for Local Studio. Use Start-Browser.bat for the core app.
  pause
  exit /b 1
)
python "%~dp0local_studio.py" %*
:done
set "code=%errorlevel%"
if not "%code%"=="0" pause
exit /b %code%
