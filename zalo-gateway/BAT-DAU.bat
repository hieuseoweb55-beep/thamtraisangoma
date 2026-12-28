@echo off
chcp 65001 >nul
title Cong Zalo Easy Carpet
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo May chua co Node.js. Vao https://nodejs.org tai ban LTS, cai xong roi chay lai file nay.
  pause
  exit /b 1
)
if not exist node_modules\zca-js (
  echo Dang cai thu vien, doi khoang 1 phut...
  call npm install --no-fund --no-audit
)
if not exist node_modules\zca-js (
  echo Cai thu vien bi loi. Chup man hinh nay gui lai.
  pause
  exit /b 1
)
if not exist cau-hinh.txt node cai-dat.mjs
:kiemtra
node index.mjs --check
if not errorlevel 1 goto zalo
if not errorlevel 3 (
  echo Chua vao duoc web. Kiem tra mang, nhan phim bat ky de thu lai.
  pause
  goto kiemtra
)
node khoa.mjs | clip
echo.
echo ============================================================
echo  Khoa da duoc CHEP SAN. Trang Cloudflare dang mo ra:
echo   1. Tim muc Variables and Secrets, bam Add
echo   2. Type: Secret    Name: ZALO_GATEWAY_KEY
echo   3. Bam vao o Value, nhan Ctrl+V, roi bam Deploy
echo  Xong quay lai day, nhan phim bat ky.
echo ============================================================
start "" "https://dash.cloudflare.com/?to=/:account/workers/services/view/thamtraisangoma/production/settings"
pause
timeout /t 10 /nobreak >nul
goto kiemtra
:zalo
if exist zalo-session.json goto chay
echo Ma QR sap hien ra. Quet bang Zalo cua so 0995858122.
node index.mjs --login
if not exist zalo-session.json (
  echo Chua dang nhap duoc. Nhan phim bat ky de lam lai.
  pause
  goto zalo
)
:chay
call 3-chay.bat
