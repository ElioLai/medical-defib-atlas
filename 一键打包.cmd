@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "ATLAS_PYTHON=python"
if exist ".venv\Scripts\python.exe" set "ATLAS_PYTHON=.venv\Scripts\python.exe"
"%ATLAS_PYTHON%" -B -X utf8 tools\build_portable.py %*
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" (
    echo Defib Atlas build or verification failed. See the message above.
    if "%~1"=="" pause
)
popd
exit /b %RESULT%
