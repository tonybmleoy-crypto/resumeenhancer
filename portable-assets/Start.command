#!/bin/bash
cd "$(dirname "$0")"

export PORT=3000
export HOSTNAME=127.0.0.1

ARCH="$(uname -m)"
if [ "$ARCH" = "arm64" ]; then
  NODE_BIN="./node-mac/arm64/node"
else
  NODE_BIN="./node-mac/x64/node"
fi

if [ ! -x "$NODE_BIN" ]; then
  chmod +x "$NODE_BIN" 2>/dev/null
fi

echo "Запускаю приложение..."
"$NODE_BIN" server.js > server.log 2>&1 &
SERVER_PID=$!
disown

sleep 2
open "http://localhost:3000"

echo ""
echo "Готово! Приложение открылось в браузере: http://localhost:3000"
echo ""
echo "Чтобы остановить приложение — закрой это окно и выполни в Terminal:"
echo "  kill $SERVER_PID"
echo "(или просто выключи компьютер / перезапусти Terminal — процесс не переживёт перезагрузку)"
echo ""
read -p "Нажми Enter, чтобы закрыть это окно (сервер продолжит работать в фоне)... "
