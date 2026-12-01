@echo off
chcp 65001 >nul
title TestHub-Server
cd /d "%~dp0"
if not exist "%~dp0start-server.js" (
  echo.
  echo  [!] Ban dang chay file nay BEN TRONG WinRAR.
  echo      Hay dong WinRAR, giai nen truoc, roi mo thu muc testhub
  echo      bang File Explorer va bam dup TestHub-Server o do.
  echo.
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo Chua co Node.js. Dang thu cai tu dong bang winget...
  winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
  if errorlevel 1 (
    echo Khong cai tu dong duoc. Hay tai Node.js 22 LTS tai https://nodejs.org roi bam lai file nay.
    start https://nodejs.org
    pause
    exit /b 1
  )
  echo Da cai xong Node.js. Dong cua so nay roi bam lai TestHub-Server.bat
  pause
  exit /b 0
)
node start-server.js
pause
