# TestHub engine — 1 image chạy được ở mọi nơi có Docker (VPS, Render, Fly, Railway, PC).
# Image Playwright đã có sẵn Chromium + thư viện hệ thống, khớp đúng bản npm.
FROM mcr.microsoft.com/playwright:v1.65.1-noble
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 && rm -rf /var/lib/apt/lists/*
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY . .
ENV HOST=0.0.0.0 PORT=4300 NODE_NO_WARNINGS=1
EXPOSE 4300
# BẮT BUỘC truyền mật khẩu: docker run -e TESTHUB_TOKEN=... (server từ chối chạy nếu thiếu)
CMD ["node", "src/server.js"]
