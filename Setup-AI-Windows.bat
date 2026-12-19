@echo off
setlocal
echo Optional local AI environment. First setup requires internet and several GB of disk space.
echo NVIDIA CUDA 12.4 PyTorch 2.5.1 environment (Python 3.11).
py -3.11 -m venv "%~dp0AI\.venv"
if errorlevel 1 goto fail
"%~dp0AI\.venv\Scripts\python.exe" -m pip install --upgrade pip
if errorlevel 1 goto fail
"%~dp0AI\.venv\Scripts\python.exe" -m pip install torch==2.5.1 torchaudio==2.5.1 --index-url https://download.pytorch.org/whl/cu124
if errorlevel 1 goto fail
"%~dp0AI\.venv\Scripts\python.exe" -m pip install demucs==4.0.1
if errorlevel 1 goto fail
echo Setup complete. Drag a song onto Separate-Stems.bat.
pause
exit /b 0
:fail
echo Setup failed. Please inspect the messages above.
pause
exit /b 1
