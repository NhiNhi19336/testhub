# TestHub — nội dung trang Google Play

Dán vào Play Console → **Phát triển (Grow) → Trang thông tin cửa hàng chính (Main store listing)**.
Tiếng Việt là ngôn ngữ mặc định; thêm bản dịch tiếng Anh (en-US) bên dưới.

---

## Tiếng Việt (vi)

**Tên ứng dụng** (≤ 30 ký tự)
```
TestHub – Kiểm thử app
```

**Mô tả ngắn** (≤ 80 ký tự)
```
Kiểm thử web, API và app Android từ điện thoại, xem kết quả trực tiếp.
```

**Mô tả đầy đủ** (≤ 4000 ký tự)
```
TestHub giúp tester và nhà phát triển chạy kiểm thử chức năng cho web, API và app Android ngay trên điện thoại, xem từng bước chạy trực tiếp.

Hai cách dùng:
• Test ngay trên máy này — không cần khoá, không cần máy tính: kiểm thử web, API và các app trên chính điện thoại (app test qua Shizuku miễn phí)
• Nối máy chủ TestHub (miễn phí, chạy trên máy tính/VPS của bạn) — thêm kịch bản YAML, visual-diff, kiểm tra DB, báo cáo CI
Muốn xem trước? Bấm "Xem thử (Demo)".

KIỂM THỬ APP ANDROID
• Lưới icon thật của các app trên máy — chạm để chọn hoặc giữ & kéo icon thả vào thanh Test
• 3 cách test: Nhanh · Như tester (tự đi khắp app, bấm từng nút, bỏ qua nút nguy hiểm) · Dùng nhiều lần (nhiều vòng liên tục, theo dõi RAM, thời gian mở, số lần văng)
• Ngay trên điện thoại: bật Shizuku 1 lần (Gỡ lỗi không dây), TestHub tự mở app, thao tác, chụp màn hình rồi quay về báo kết quả
• Ném file vào là test: .apk, .apks/.xapk/.apkm (APK tách phần), .aab (qua máy chủ); file web .html, .zip, .tgz
• Giám sát nhiều site (hệ thống đại lý): thương hiệu, tên đại lý, kiểm giá niêm yết, khuyến mãi hết hạn, logo, số ĐT, link hỏng, SSL, so với lần quét trước, xuất CSV
• Doanh nghiệp: cảnh báo Telegram/webhook, bảng tổng quan, báo cáo PDF, tài khoản & phân quyền
• Qua máy chủ: chạy 1 lần trên nhiều điện thoại/máy ảo đang nối; giả lập nhiều model (iPhone, Galaxy, Pixel, iPad, PC) khi test web; hẹn giờ chạy hằng ngày/tuần/tháng
• Mỗi lượt kiểm thử: thời gian khởi động, app còn chạy, ảnh chụp màn hình, đọc giao diện, về nền rồi mở lại, xoay ngang, crash/ANR, bộ nhớ, phiên bản, SDK, dung lượng và quyền app xin

KIỂM THỬ WEB & API
• Dán link web để kiểm thử nhanh: mở trang, kiểm tra hiển thị, tiêu đề, tốc độ phản hồi, chụp màn hình
• Kịch bản YAML: đăng nhập, điền form, bấm nút, so sánh giao diện với ảnh mẫu (visual-diff), kiểm tra dữ liệu trong cơ sở dữ liệu, gọi API
• Chọn case cần chạy, số lượt lặp để bắt lỗi chập chờn, thời gian chờ tối đa, dừng khi gặp lỗi đầu tiên

KẾT QUẢ & LỊCH SỬ
• Xem từng bước chạy trực tiếp kèm ảnh chụp
• Lịch sử các lần chạy, tỉ lệ đạt
• Máy chủ xuất báo cáo HTML và JUnit XML cho CI

RIÊNG TƯ
• Không quảng cáo, không công cụ phân tích, không tài khoản
• Ứng dụng chỉ kết nối tới máy chủ do chính bạn nhập; dữ liệu kiểm thử nằm trên máy của bạn
• Bắt buộc HTTPS và mật khẩu truy cập

TestHub dùng để kiểm thử chức năng trên các app bạn có quyền kiểm thử. Ứng dụng không dùng để tấn công hay làm quá tải ứng dụng khác.
```

---

## English (en-US)

**App name** (≤ 30)
```
TestHub – App Testing
```

**Short description** (≤ 80)
```
Run functional tests for websites, APIs and Android apps from your phone.
```

**Full description**
```
TestHub lets testers and developers run functional tests for websites, APIs and Android apps from their phone and watch every step live.

Two ways to use it:
• Test on this phone — no key, no computer: real tests for websites, APIs and the apps on this phone (app testing via the free Shizuku app)
• Connect a TestHub server (free, runs on your computer or VPS) — adds YAML scripts, visual diff, database checks and CI reports
Want a quick look? Tap "Xem thử (Demo)".

ANDROID APP TESTING
• A grid of the real app icons on the device — tap to select, or hold and drag an icon onto the Test bar
• 3 test styles: Quick · Like a tester (explores the app, taps every button, skips risky ones) · Repeated use (many cycles; tracks memory, launch time and crashes)
• Right on the phone: enable Shizuku once (Wireless debugging); TestHub opens the app, drives it, takes screenshots and comes back with the results
• Drop a file to test it: .apk, .apks/.xapk/.apkm (split APKs), .aab (via the server); web files .html, .zip, .tgz
• Monitor many sites (dealer networks): brand, dealer name, list-price checks, expired promotions, logo, phone numbers, broken links, SSL, changes since last scan, CSV export
• For teams: Telegram/webhook alerts, overview dashboard, PDF reports, user accounts and roles
• With a server: run once across several connected phones/emulators; emulate many models (iPhone, Galaxy, Pixel, iPad, desktop) for web tests; schedule daily/weekly/monthly runs
• Each run checks: startup time, app still running, screenshots, UI structure, background and resume, landscape rotation, crashes/ANRs, memory, version, SDK, size and requested permissions

WEB & API TESTING
• Paste a URL for a quick test: page load, rendering, title, response time, screenshot
• YAML scripts: log in, fill forms, click, compare the UI with a baseline image (visual diff), check database values, call APIs
• Choose cases, repeat runs to catch flaky tests, set timeouts, stop on first failure

RESULTS & HISTORY
• Live step-by-step results with screenshots
• Run history and pass rate
• HTML and JUnit XML reports from the server for CI

PRIVACY
• No ads, no analytics, no accounts
• The app only connects to the server address you enter; test data stays on your devices
• HTTPS and an access password are required

TestHub is for functional testing of apps you are authorized to test. It is not a tool for attacking or overloading other apps.
```

---

## Thông tin khác
| Mục | Điền |
|-----|------|
| Danh mục | **Công cụ (Tools)** |
| Thẻ gợi ý | Công cụ dành cho nhà phát triển, Năng suất |
| Email liên hệ | *(email của bạn — giống trang quyền riêng tư)* |
| Trang web | *(tuỳ chọn)* |
| Chính sách quyền riêng tư | link trang `privacy.html` sau khi host (điền email trước) |

## Đồ hoạ (trong zip này)
| Mục Play | File | Kích thước |
|----------|------|-----------|
| Biểu tượng | `icon-512.png` | 512×512 |
| Hình ảnh nổi bật | `feature-graphic.jpg` | 1024×500 |
| Ảnh chụp điện thoại (2–8) | `screenshots/phone/*.jpg` | 1080×1920 |
| Ảnh máy tính bảng 7 inch | `screenshots/tablet-7/*.jpg` | 1200×1920 |
| Ảnh máy tính bảng 10 inch | `screenshots/tablet-10/*.jpg` | 1600×2560 |

## Ghi chú phát hành 1.0.0
```
<vi-VN>
Phiên bản đầu tiên: kiểm thử web, API và app Android ngay trên điện thoại (Shizuku) hoặc qua máy chủ; ném file .apk/.apks/.xapk/.apkm/.aab, .html/.zip/.tgz là test; chế độ xem thử.
</vi-VN>
<en-US>
First release: web, API and Android app testing right on the phone (Shizuku) or via a server; drop .apk/.apks/.xapk/.apkm/.aab or .html/.zip/.tgz files to test them; demo mode.
</en-US>
```
