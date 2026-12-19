@echo off
setlocal
where dotnet >nul 2>&1
if errorlevel 1 (
  echo .NET 8 SDK is required. Use Start-Windows.bat without building.
  pause
  exit /b 1
)
dotnet publish "%~dp0Windows\NectraForma.csproj" -c Release -r win-x64 --self-contained false -o "%~dp0Desktop"
if errorlevel 1 (
  echo Build failed. See the messages above.
  pause
  exit /b 1
)
echo Build complete: Desktop\NectraForma.exe
start "" "%~dp0Desktop\NectraForma.exe"
