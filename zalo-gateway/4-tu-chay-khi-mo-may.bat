@echo off
cd /d "%~dp0"
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup')+'\Zalo Easy Carpet.lnk');$s.TargetPath=(Join-Path (Get-Location).Path '3-chay.bat');$s.WorkingDirectory=(Get-Location).Path;$s.WindowStyle=7;$s.Save()"
if errorlevel 1 (
  echo Chua dat duoc tu chay. Chup man hinh nay gui lai.
  pause
  exit /b 1
)
echo Xong. Tu nay dang nhap Windows la cong Zalo tu chay, cua so thu nho duoi thanh taskbar.
echo Dang mo cong Zalo ngay bay gio...
start "Cong Zalo Easy Carpet" "%~dp03-chay.bat"
pause
