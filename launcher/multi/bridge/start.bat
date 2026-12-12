@echo off
chcp 65001 >nul
title StreamStorm Мост (мультиэфир)
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Нужен Node.js 20 или новее. Сейчас откроется страница загрузки: скачайте LTS, установите и запустите start.bat ещё раз.
  start https://nodejs.org/
  pause
  exit /b 1
)
if not exist node_modules\tiktok-live-connector (
  echo Первый запуск: ставлю компоненты, это займёт минуту...
  call npm install --omit=dev --no-audit --no-fund
  if errorlevel 1 (
    echo Не получилось установить компоненты. Проверьте интернет и запустите ещё раз.
    pause
    exit /b 1
  )
)
node ssbridge.mjs
pause
