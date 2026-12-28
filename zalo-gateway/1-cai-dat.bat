@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo May chua co Node.js. Vao https://nodejs.org tai ban LTS, cai xong roi chay lai file nay.
  pause
  exit /b 1
)
call npm install --no-fund --no-audit
if errorlevel 1 (
  echo Cai thu vien bi loi. Chup man hinh nay gui lai.
  pause
  exit /b 1
)
node cai-dat.mjs
start "" notepad "%~dp0cau-hinh.txt"
pause
