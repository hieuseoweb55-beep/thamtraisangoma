@echo off
cd /d "%~dp0"
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup')+'\Zalo Easy Carpet.lnk');$s.TargetPath=(Join-Path (Get-Location).Path '3-chay.bat');$s.WorkingDirectory=(Get-Location).Path;$s.Save()"
if errorlevel 1 (echo Chua dat duoc tu chay. Chup man hinh nay gui lai.) else (echo Xong. Tu nay dang nhap Windows la cong Zalo tu chay.)
pause
