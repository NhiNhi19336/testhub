#!/usr/bin/env bash
# Linux: bấm đúp (chọn "Run") hoặc ./TestHub-Server.sh
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Chưa có Node.js 22 — cài tại https://nodejs.org (hoặc: sudo apt install nodejs npm) rồi chạy lại."
  read -r -p "Enter để đóng" _; exit 1
fi
node start-server.js
read -r -p "Đã tắt. Enter để đóng" _
