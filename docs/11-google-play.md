# 11 · Đưa TestHub lên Google Play

Thứ tự đúng theo Play Console. Câu trả lời soạn sẵn, cái nào cần bạn quyết thì có ghi chú.

## 0. Trước khi tạo app

| Kiểm | Trạng thái |
|------|-----------|
| Target SDK ≥ 36 (bắt buộc với app mới từ 31/08/2026) | ✅ workflow "3 - Build AAB (có plugin)" dùng Capacitor 8.6.3 → targetSdk 36, minSdk 24 |
| File AAB đã ký | ✅ workflow ký bằng khoá trong Secrets (dùng chung cho mọi app của bạn) |
| Icon thích ứng + monochrome + màn chờ | ✅ `android-res/` trong zip mobile |
| Quyền xin | ✅ INTERNET · FOREGROUND_SERVICE + FOREGROUND_SERVICE_SPECIAL_USE · POST_NOTIFICATIONS · quyền API Shizuku. **Không** QUERY_ALL_PACKAGES (chỉ `<queries>` intent LAUNCHER + gói Shizuku) |
| Dịch vụ tiền cảnh `specialUse` | ⚠️ phải khai ở mục **Quyền dịch vụ trên nền trước** (xem mục 2) |
| Chạy không mạng / không gọi bên thứ ba | ✅ phông nhúng sẵn, không Google Fonts, không SDK |
| Người duyệt vào được app | ✅ nút **Xem thử (Demo)** ở màn hình đầu |
| Trang chính sách quyền riêng tư | ⚠️ điền email vào `privacy.html` rồi host (giống 2 app trước) |

**Build AAB:** up `testhub-mobile-1.0.0.zip` (bản đủ tính năng, có plugin Shizuku) lên repo build của bạn → chạy **"3 - Build AAB (có plugin)"** → Tên app `TestHub` · Package ID `com.tuehi.testhub` · Tên phiên bản `1.0.0` · Mã phiên bản để trống.

> **Tài khoản cá nhân tạo sau 13/11/2023:** phải chạy **test kín ≥ 12 tester, liên tục 14 ngày** rồi mới xin lên bản chính thức (production). Bắt đầu test kín càng sớm càng tốt.

## 1. Tạo ứng dụng
- Tên: `TestHub – Kiểm thử app` · Ngôn ngữ mặc định: Tiếng Việt · Ứng dụng · Miễn phí.

## 2. Thiết lập ứng dụng (Dashboard → "Thiết lập ứng dụng")

### Quyền truy cập ứng dụng (App access)
Chọn **"Tất cả hoặc một số chức năng bị hạn chế"**, thêm hướng dẫn (viết tiếng Anh cho người duyệt):
```
Name: Demo mode (no login needed)
Instructions: TestHub is a client for a self-hosted TestHub test server. Reviewers do not
need a server or credentials: on the first screen tap "Xem thử (Demo) — không cần server"
(Try demo). Demo mode uses built-in sample data and shows every feature: web tests (Web tab),
Android app tests (App tab: tap any sample app icon, then "Test"), test scripts (Kịch bản tab) and run history (Lịch sử tab). To leave demo mode,
tap "Nối máy chủ". The first screen also offers "Test ngay trên máy này" (Test on this phone), which runs real web/API checks on the device without any server or password. Testing other installed apps directly on the phone additionally needs the free Shizuku app (Google Play), started once via Wireless debugging; the Demo mode shows this whole flow with sample apps.
Username / Password: (leave empty — not required)
```

### Quyền dịch vụ trên nền trước (Foreground service permissions)
Play Console → **Nội dung ứng dụng → Quyền dịch vụ trên nền trước** → chọn **Khác (Special use)** và dán:
```
TestHub is a QA tool. When the user taps "Test" on an installed app, TestHub opens that app and drives it
(taps, screenshots, memory/launch-time checks) through the user-enabled Shizuku service. During that time
the app under test is in the foreground and TestHub is in the background, so a foreground service with an
ongoing "TestHub đang kiểm thử" notification keeps the user-started test session alive. It starts only on
the user's tap and stops as soon as the run finishes (usually 1–10 minutes). No data leaves the device.
```
Play có thể xin **link video** ngắn: quay màn hình cảnh bấm Test → app được test mở → thông báo hiện → kết quả quay về TestHub, up YouTube (không công khai), dán link.

### Quảng cáo
**Không**, ứng dụng không chứa quảng cáo.

### Xếp hạng nội dung (Content rating)
- Email liên hệ của bạn · Danh mục: **Tiện ích, năng suất, liên lạc hoặc khác (Utility, Productivity…)**.
- Bạo lực, tình dục, ngôn ngữ thô tục, chất kích thích, cờ bạc: **Không**.
- Người dùng tương tác / chia sẻ nội dung với nhau: **Không** · Chia sẻ vị trí: **Không** · Mua hàng kỹ thuật số: **Không**.
- Kết quả dự kiến: **Mọi người (Everyone) / PEGI 3 / IARC 3+**.

### Đối tượng mục tiêu
- Độ tuổi: **18 tuổi trở lên** (công cụ cho người làm phần mềm).
- Có thể thu hút trẻ em ngoài ý muốn: **Không**.

### An toàn dữ liệu (Data safety)
App **không gửi gì cho nhà phát triển hay bên thứ ba**. Dữ liệu chỉ đi tới **máy chủ do người dùng tự nhập**. Google chưa có hướng dẫn rõ cho trường hợp này, nên dưới đây là **cách khai thận trọng**: khai có thu thập để phục vụ chức năng, không chia sẻ.

| Câu hỏi | Trả lời |
|---------|---------|
| Thu thập hoặc chia sẻ dữ liệu người dùng? | **Có** |
| Mọi dữ liệu được mã hoá khi truyền? | **Có** (app bắt buộc HTTPS) |
| Cho phép người dùng yêu cầu xoá dữ liệu? | **Có**: dữ liệu nằm trên máy chủ của chính họ; dữ liệu trong app xoá bằng *Xoá dữ liệu ứng dụng* hoặc gỡ app |
| Loại dữ liệu | **Hoạt động ứng dụng → Nội dung khác do người dùng tạo** (link, kịch bản, kết quả kiểm thử) |
| ↳ Thu thập / Chia sẻ | Thu thập: **Có** · Chia sẻ: **Không** |
| ↳ Xử lý tạm thời? | **Không** (lưu trên máy chủ của người dùng) |
| ↳ Bắt buộc hay tuỳ chọn? | **Bắt buộc** (cần để chạy kiểm thử) |
| ↳ Mục đích | **Chức năng ứng dụng** |

**Danh sách app đã cài / ảnh chụp màn hình** (tính năng test trên máy qua Shizuku) chỉ xử lý **trên điện thoại**, không gửi đi đâu → theo định nghĩa của Google *không tính là "thu thập"*, không cần khai thêm loại dữ liệu.

Muốn khai "Không thu thập" (vì nhà phát triển không nhận được gì) thì nên hỏi hỗ trợ Play trước. Khai thiếu có thể bị gỡ app, khai thừa thì không sao.

### Ứng dụng tin tức / Sức khoẻ / Tài chính / Chính phủ
**Không** với tất cả.

## 3. Trang thông tin cửa hàng
Dán nội dung từ `listing.md`. Đồ hoạ lấy trong zip store: icon 512, ảnh nổi bật 1024×500, 6 ảnh điện thoại, 2 ảnh tablet 7", 2 ảnh tablet 10". Danh mục **Công cụ**. Link chính sách quyền riêng tư.

## 4. Phát hành
1. **Kiểm thử → Kiểm thử kín** → tạo bản phát hành → tải `app-release.aab` (artifact của workflow AAB) → ghi chú phát hành trong `listing.md`.
2. Lần đầu Play hỏi **Play App Signing** → đồng ý, dùng khoá hiện có làm *upload key*.
3. Thêm tester (danh sách email hoặc Google Group) → gửi **link tham gia** cho tester.
4. Đủ 12 tester × 14 ngày (nếu áp dụng) → **Xin quyền truy cập bản chính thức** → phát hành.
5. Mỗi bản cập nhật: build lại AAB (mã phiên bản tự tăng), tăng *Tên phiên bản* (1.0.1…).

**Mẹo:** bản test kín đã cài từ Play hiện sẵn trong lưới app của TestHub — chọn là test. Hoặc ném thẳng file `.aab`/`.apk` vào tab 📱 App.

## Nguồn
- [Play — Yêu cầu API đích (target SDK)](https://developer.android.com/google/play/requirements/target-sdk) · [Hỗ trợ Play Console](https://support.google.com/googleplay/android-developer/answer/11926878)
- [Play — Cung cấp quyền truy cập cho người duyệt](https://support.google.com/googleplay/android-developer/answer/15748846) · [Chuẩn bị app để xét duyệt](https://support.google.com/googleplay/android-developer/answer/9815348)
- [Play — Yêu cầu kiểm thử với tài khoản cá nhân mới](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Play — Mục An toàn dữ liệu](https://support.google.com/googleplay/android-developer/answer/10787469)
- [Capacitor — tràn viền & vùng an toàn](https://capawesome.io/blog/capacitor-edge-to-edge-and-safe-areas-guide/)
