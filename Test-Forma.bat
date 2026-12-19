@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js is required for automated tests.
  pause
  exit /b 1
)
if not exist "%~dp0node_modules\@napi-rs\canvas" (
  echo Run npm install first to install the pinned test dependency.
  pause
  exit /b 1
)
where py >nul 2>&1
if not errorlevel 1 (
  py -3 tests\run_suite.py --core --report test-report.json
  goto done
)
python tests\run_suite.py --core --report test-report.json
:done
set "code=%errorlevel%"
pause
exit /b %code%
