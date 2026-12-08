@echo off
setlocal
cd /d "%~dp0"
set "CV_NODE=node"
"%CV_NODE%" -e "process.exit(Number(process.versions.node.split('.')[0])>=20?0:1)" >nul 2>nul
if not errorlevel 1 goto run
set "CV_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
"%CV_NODE%" -e "process.exit(Number(process.versions.node.split('.')[0])>=20?0:1)" >nul 2>nul
if not errorlevel 1 goto run
echo Install Node.js 20 or newer, then run build-cv.cmd again.
exit /b 1
:run
"%CV_NODE%" "%~dp0scripts\build-cv.cjs" %*
exit /b %errorlevel%
