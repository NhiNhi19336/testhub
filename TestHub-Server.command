#!/usr/bin/env bash
# macOS: bấm đúp. Lần đầu bị chặn: chuột phải → Open → Open.
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Chưa có Node.js 22 — cài tại https://nodejs.org rồi chạy lại."; open https://nodejs.org
  read -r -p "Enter để đóng" _; exit 1
fi
node start-server.js
read -r -p "Đã tắt. Enter để đóng" _
