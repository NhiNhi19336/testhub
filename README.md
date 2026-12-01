# TestHub · kiểm thử web, API & app Android

Công cụ chạy kiểm thử **chức năng** cho web, API và app Android — trên **điện thoại**, **PC/laptop** hoặc **máy chủ**. Chia sẻ công khai để tham khảo.

> Mã giao diện, lõi test và engine trong repo này là **bản phát hành đã làm rối (obfuscate) / nén** — chạy được ngay, không phải mã nguồn gốc.

## Tính năng
- **Web/API**: dán link → kiểm tải trang, tiêu đề, tốc độ, header bảo mật, chụp màn hình · **giả lập nhiều model** (iPhone, Galaxy, Pixel, iPad, PC) + kiểm tràn ngang · test file `.html/.zip/.tgz`.
- **App Android**: lưới icon thật các app trên máy · 3 cách test: ⚡ Nhanh · 🧭 Như tester (tự bấm khắp app, bỏ qua nút nguy hiểm) · 🔁 Dùng nhiều lần (theo dõi RAM rò, mở chậm dần, văng) · ném file `.apk .apks .xapk .apkm .aab` để cài rồi test.
  - **Ngay trên điện thoại** qua [Shizuku](https://shizuku.rikka.app/) (không cần PC) · hoặc **qua PC** bằng adb, **nhiều máy/máy ảo cùng lúc**.
- **Kịch bản YAML**: web · api · android · visual-diff · db (sqlite/pg/mysql) · shell · plugin · **dán kịch bản** chạy ngay (app & PC).
- **🏢 Nhiều site · hệ thống đại lý**: quét hàng loạt domain theo cấp — thương hiệu, tên đại lý, giá/trường theo selector, số ĐT/email, link hỏng, SSL, **so với lần quét trước**, xuất CSV.
- **⏰ Hẹn giờ**: một lần · mỗi N phút (≥30) · hằng ngày/tuần/tháng.
- Lịch sử, báo cáo HTML + JUnit XML (CI), chế độ **Demo** không cần gì.

## Tải về (thư mục [`downloads/`](downloads))
| File | Dùng |
|------|------|
| [`TestHub-1.0.0-build2005.apk`](downloads/TestHub-1.0.0-build2005.apk) | cài thẳng lên Android (bản dự phòng đã build, có plugin Shizuku — build trước khi có giả lập nhiều model, hẹn giờ, dán kịch bản, nhiều site; muốn đủ thì build lại từ `testhub-mobile`) |
| [`testhub-1.0.0.zip`](downloads/testhub-1.0.0.zip) | engine cho PC/laptop (Windows/Mac/Linux) — giải nén, bấm đúp `TestHub-Server` |
| [`testhub-mobile-1.0.0.zip`](downloads/testhub-mobile-1.0.0.zip) | gói web cho workflow build APK/AAB **có plugin** (Capacitor 8) |
| [`testhub-mobile-lite-1.0.0.zip`](downloads/testhub-mobile-lite-1.0.0.zip) | như trên, không plugin (dự phòng) |
| [`testhub-store-1.0.0.zip`](downloads/testhub-store-1.0.0.zip) | ảnh, mô tả, trang quyền riêng tư cho Google Play |

## Thư mục
| Thư mục | Nội dung |
|---------|----------|
| `/` (gốc) | engine máy chủ: `src/` (Node), `public/` (giao diện), `bin/` (Rust/Go), `py/`, launcher, Docker |
| `docs/` | hướng dẫn 00–12 (bắt đầu, kịch bản, mobile, visual/db, mock, CI, bảo vệ mã, build app, plugin, đa nền tảng, Google Play, nhiều site) |
| `mobile/` | gói app (`www/`, icon `android-res/`, plugin, `build.json`) — build bằng Capacitor 8 (xem `docs/08-build-app.md`) |
| `native/` | plugin Capacitor `capacitor-testhub-shell` (Java · Shizuku) |
| `store/` | nội dung Google Play |

## Chạy nhanh
```bash
# PC/laptop (cần Node 22+): giải nén testhub-1.0.0.zip rồi
node start-server.js          # hoặc bấm đúp TestHub-Server.bat / .command / .sh
# Docker
docker compose up -d          # nhớ đặt TESTHUB_TOKEN
```
App điện thoại: cài APK → **📱 Test ngay trên máy này** (không cần khoá) · **🔐 Nối máy chủ** · **Xem thử (Demo)**.

## Dùng có trách nhiệm
Chỉ kiểm thử app/site bạn sở hữu hoặc được phép. Đây là kiểm thử chức năng — không dùng để tấn công, làm quá tải hay tạo tương tác/lượt xem giả.

Bên thứ ba kèm theo: phông Inter / Space Grotesk / JetBrains Mono (SIL OFL), js-yaml (MIT), app-info-parser (MIT), Shizuku API (Apache 2.0), Capacitor (MIT).
