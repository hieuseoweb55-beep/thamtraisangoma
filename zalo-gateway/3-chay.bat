@echo off
chcp 65001 >nul
title Cong Zalo Easy Carpet
cd /d "%~dp0"
:lap
node index.mjs
if %errorlevel%==3 goto dung
if %errorlevel%==4 (
  echo Thu lai sau 10 phut...
  timeout /t 600 /nobreak >nul
  goto lap
)
echo Tu chay lai sau 60 giay...
timeout /t 60 /nobreak >nul
goto lap
:dung
echo Cong da dung. Xu ly theo dong bao o tren roi chay lai file nay.
pause
