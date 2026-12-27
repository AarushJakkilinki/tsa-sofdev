@echo off
setlocal
cd /d "%~dp0"
node --version >nul 2>&1
if errorlevel 1 (
  echo Node.js is required. Install Node.js 22.5 or newer, then run this file again.
  pause
  exit /b 1
)
for /f "delims=v tokens=1" %%V in ('node --version') do set NODE_VERSION=%%V
node -e "const [major,minor]=process.versions.node.split('.').map(Number); if(major<22 || (major===22 && minor<5)){process.exit(1)}"
if errorlevel 1 (
  echo CodeUp requires Node.js 22.5 or newer. Current version: %NODE_VERSION%
  pause
  exit /b 1
)
start "CodeUp Server" /D "%~dp0" cmd /k "npm start"
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:5000
exit /b 0
