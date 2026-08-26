@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PORT=3000
set HOSTNAME=127.0.0.1

echo Запускаю приложение...
start "ResumeApp Server (не закрывай это окно)" /min cmd /c "node\node.exe server.js"

timeout /t 2 /nobreak >nul
start "" http://localhost:3000

echo.
echo Готово! Приложение открылось в браузере: http://localhost:3000
echo.
echo Это окно можно закрыть.
echo Чтобы полностью остановить приложение — закрой окно
echo "ResumeApp Server (не закрывай это окно)" в панели задач.
echo.
pause
