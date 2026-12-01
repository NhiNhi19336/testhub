# 13 · Dùng cho doanh nghiệp: cảnh báo · tổng quan · PDF · phân quyền

Tất cả ở tab 🕘 **Lịch sử**. Cảnh báo, PDF, tài khoản chạy trên **máy chủ** (PC/laptop/VPS luôn bật).

## 📊 Tổng quan
Biểu đồ **tỉ lệ đạt theo ngày** (7 / 30 / 90 ngày) + **lỗi nhiều nhất** (case, site đại lý hay hỏng). Nút **⬇ PDF**: báo cáo gồm KPI, biểu đồ, lỗi nhiều nhất, các lần chạy (máy chủ dựng bằng Chromium). Lịch sử giữ 1000 lần chạy gần nhất.

## 🔔 Cảnh báo tự động (chỉ quản trị)
Mọi lượt chạy — **kể cả hẹn giờ** — có lỗi (hoặc mọi lượt, tuỳ chọn) → gửi tin:
- **Telegram**: tạo bot với @BotFather → lấy *token*; nhắn bot 1 câu; lấy *chat id* (vd @userinfobot, hoặc id nhóm). Dán vào → **Lưu** → **Gửi thử**.
- **Webhook** (https): Slack · Discord · Google Chat · Mattermost · n8n/Make (từ đó chuyển tiếp Zalo, email…). Gửi JSON `{ "text": "...", "content": "..." }`.
- **PDF tuần**: tick → thứ 2 lúc 08:00 (giờ máy chủ) gửi PDF 7 ngày qua Telegram. Nút **Gửi PDF tuần ngay** để thử.
- Đặt `TESTHUB_URL=https://link-cua-ban` để tin nhắn kèm link mở TestHub.
Cấu hình lưu ở `reports/_notify.json` (token Telegram không hiện lại trên giao diện).

## 👥 Tài khoản & phân quyền (chỉ quản trị)
| Quyền | Làm được |
|-------|----------|
| **Quản trị** | đăng nhập bằng **mật khẩu chung** (`TESTHUB_TOKEN`) — mọi thứ: hẹn giờ, cảnh báo, tài khoản |
| **Tester** | chạy test web/app, quét site, dán kịch bản, cài file app |
| **Chỉ xem** | xem kết quả, lịch sử, tổng quan, tải PDF — không chạy/sửa |

Tạo tài khoản: tên (2–32 ký tự) + mật khẩu (≥6) + quyền. Người dùng đăng nhập: ô **Tên tài khoản** + **Mật khẩu**. Đổi mật khẩu = thêm lại cùng tên (phiên cũ hết hạn ngay). Mật khẩu lưu dạng băm có muối trong `reports/_users.json`.

> Chỉ có tác dụng khi máy chủ đặt `TESTHUB_TOKEN` (chế độ mở ra mạng). Chạy cục bộ không khoá thì ai mở cũng là quản trị.
