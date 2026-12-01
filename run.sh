#!/usr/bin/env bash
# TestHub launcher. Chạy: ./run.sh  (mặc định cổng 4300)
cd "$(dirname "$0")"
# Nếu Playwright báo thiếu trình duyệt, chạy 1 lần: npx playwright install chromium
# hoặc trỏ sẵn binary: export TH_CHROME=/duong/dan/chrome
export PORT="${PORT:-4300}"
export NODE_NO_WARNINGS=1   # ẩn cảnh báo "SQLite experimental" của Node
echo "TestHub → http://localhost:$PORT"
exec node src/server.js
