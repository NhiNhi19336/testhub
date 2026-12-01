# TestHub · kiểm thử web, API & app Android

Tool kiểm thử **chức năng** cho web, API và app Android — chạy trên **điện thoại**, **PC/laptop** hoặc **máy chủ**.

> Code mình viết kiểu vibe cho vui, chạy được là mừng 😄 Thích thì tải về dùng, tham khảo thoải mái.

## Làm được gì
- **Web/API** — dán link là test: tải trang, tiêu đề, tốc độ, header bảo mật, chụp màn hình · **giả lập nhiều máy** (iPhone, Galaxy, Pixel, iPad, PC) + kiểm tràn ngang · test file `.html/.zip/.tgz`.
- **App Android** — lưới icon thật các app trên máy · ⚡ Nhanh · 🧭 Như tester (tự bấm khắp app, né nút nguy hiểm) · 🔁 Dùng nhiều lần (RAM rò, mở chậm dần, văng) · ném file `.apk .apks .xapk .apkm .aab` vào là cài rồi test.
  - Ngay trên điện thoại qua [Shizuku](https://shizuku.rikka.app/) (không cần PC) · hoặc qua PC bằng adb, **nhiều máy/máy ảo một lượt**.
- **Kịch bản YAML** — web · api · android · so ảnh · database · shell · plugin · **dán kịch bản** chạy luôn.
- **🏢 Nhiều site · hệ thống đại lý** — quét hàng loạt domain theo cấp: thương hiệu, tên đại lý, **giá niêm yết lệch bao nhiêu %**, **khuyến mãi hết hạn chưa gỡ**, logo, số ĐT/email, link hỏng, SSL, ảnh trang chủ, **so với lần quét trước**, xuất CSV.
- **Doanh nghiệp** — 📊 tổng quan (biểu đồ, lỗi nhiều nhất) · ⬇ **PDF** · 🔔 **cảnh báo Telegram / Slack / Discord / webhook** · PDF tuần tự gửi · 👥 **tài khoản & phân quyền** (quản trị / tester / chỉ xem).
- **⏰ Hẹn giờ** — một lần · mỗi N phút · hằng ngày / tuần / tháng.
- Lịch sử, báo cáo HTML + JUnit (CI), chế độ **Demo** không cần gì.

## Tải về — thư mục [`downloads/`](downloads)
| File | Dùng |
|------|------|
| [`TestHub-1.0.0-build2005.apk`](downloads/TestHub-1.0.0-build2005.apk) | cài thẳng lên Android (bản dự phòng, build sớm — chưa có các tính năng mới nhất; muốn đủ thì build lại từ `testhub-mobile`) |
| [`testhub-1.0.0.zip`](downloads/testhub-1.0.0.zip) | bản PC/laptop (Windows/Mac/Linux) — giải nén, bấm đúp `TestHub-Server` |
| [`testhub-mobile-1.0.0.zip`](downloads/testhub-mobile-1.0.0.zip) | gói để build APK/AAB **có plugin** (Capacitor 8) |
| [`testhub-mobile-lite-1.0.0.zip`](downloads/testhub-mobile-lite-1.0.0.zip) | như trên, không plugin |
| [`testhub-store-1.0.0.zip`](downloads/testhub-store-1.0.0.zip) | ảnh, mô tả, trang quyền riêng tư cho Google Play |

## Thư mục
| Thư mục | Có gì |
|---------|-------|
| `/` | máy chủ: `src/` (Node), `public/` (giao diện), `bin/` (Rust/Go), `py/`, launcher, Docker |
| `docs/` | hướng dẫn 00–13 |
| `mobile/` | gói app (`www/`, icon, plugin, `build.json`) |
| `native/` | plugin Capacitor `capacitor-testhub-shell` (Java · Shizuku) |
| `store/` | nội dung Google Play |

## Chạy thử
```bash
node start-server.js          # cần Node 22+ · hoặc bấm đúp TestHub-Server.bat / .command / .sh
docker compose up -d          # nhớ đặt TESTHUB_TOKEN
```
App điện thoại: **📱 Test ngay trên máy này** · **🔐 Nối máy chủ** · **Xem thử (Demo)**.

## Dùng có trách nhiệm
Chỉ test app/site của mình hoặc được phép. Đây là kiểm thử chức năng — không dùng để tấn công, làm quá tải hay tạo lượt xem/tương tác giả.

Bên thứ ba: phông Inter / Space Grotesk / JetBrains Mono (SIL OFL), js-yaml (MIT), cheerio (MIT), app-info-parser (MIT), Shizuku API (Apache 2.0), Capacitor (MIT), Playwright (Apache 2.0).
