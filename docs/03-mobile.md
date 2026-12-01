# 03 · Test app mobile (Android/iOS)

## Cách 1 · Ngay trên điện thoại, không cần máy tính (Shizuku)

Dùng app TestHub bản build **"có plugin"** (`testhub-mobile-1.0.0.zip`). Màn đầu chọn **📱 Test ngay trên máy này** → tab **📱 App**.

1. **Cài Shizuku** (miễn phí, Google Play — nút có sẵn trong app).
2. **Bật Shizuku** (1 lần, không cần PC): Cài đặt → Thông tin điện thoại → bấm *Số hiệu bản tạo* 7 lần → Tuỳ chọn nhà phát triển → **Gỡ lỗi không dây** → *Ghép nối bằng mã* → nhập mã vào thông báo của Shizuku → mở Shizuku bấm **Bắt đầu**. Khởi động lại máy thì bấm *Bắt đầu* lại.
3. Về TestHub → **Cấp quyền** → lưới icon thật các app trên máy hiện ra.
4. Chọn cách test (⚡ Nhanh · 🧭 Như tester · 🔁 Dùng nhiều lần), chạm/kéo icon xuống thanh Test. TestHub mở app được test, tự thao tác, xong **tự quay về** TestHub với kết quả + ảnh chụp. Trong lúc chạy có thông báo "TestHub đang kiểm thử" — đừng tắt nó.
5. **Ném file app** (**⬆ Cài file app** hoặc kéo thả): `.apk` · `.apks` / `.xapk` / `.apkm` (APK tách phần) → cài qua Shizuku rồi test luôn. `.aab` cần Java để đổi sang APK → dùng máy chủ PC (Cách 2).
6. App test kín đã cài từ Play (bạn là tester) thì có sẵn trong lưới — chọn là test.

> Lịch sử lưu trên máy. Cùng lõi test với bản máy chủ (`public/th-android.js`), kết quả như nhau.
> App test bằng Shizuku chạy với quyền *shell* (như adb) — chỉ dùng trên máy và app bạn có quyền test.

## Nhiều máy cùng lúc (máy chủ PC)

- Nối nhiều điện thoại (USB/Wi-Fi) và/hoặc **máy ảo Android Studio** (AVD — hiện là `emulator-5554`, ghi "máy ảo"): tất cả hiện trong *Điện thoại đang nối*.
- Tick nhiều máy (hoặc **Chọn cả N máy**) → chọn app → **Test** 1 lần: mỗi máy 1 case, kết quả + ảnh riêng, chạy lần lượt trong 1 lượt.
- **⬆ Cài file app** khi đã tick nhiều máy → cài lên tất cả rồi test.
- Web: chọn nhiều **model giả lập** ở tab ⚡ Web (iPhone 15/SE, Galaxy S24/A55, Pixel 7, iPad Mini/Pro 11, Galaxy Tab S9, PC) → mỗi model: đúng màn hình, tỉ lệ điểm ảnh, cảm ứng, user-agent, kiểm **tràn ngang**, chụp.
- API: `POST /api/android/test` `{ "package": "com.ten.app", "serials": "all" | ["R58M123","emulator-5554"], "mode": "explore" }`.

## Cách 2 · Qua máy chủ TestHub trên PC (tab 📱 App, không cần viết kịch bản)

1. Nối điện thoại vào máy chạy server: **Gỡ lỗi không dây** (cùng Wi-Fi, ghép đôi bằng mã ngay trong tab) hoặc **cáp USB**.
2. Chọn 1 trong 3:
   - **App đã cài** (từ Play, APK…) → bấm **Test**.
   - **⬆ Cài file app** / kéo thả: `.apk` · `.apks` `.xapk` `.apkm` (APK tách phần, `adb install-multiple`) · `.aab` (server tự tải **bundletool** của Google, đổi sang APK ký bằng khoá thử riêng của TestHub — cần **Java 17+** trên máy server) → cài rồi test.
   > `.aab` ký khoá thử: nếu máy đang có bản cùng tên từ Play (khoá khác) → gỡ bản cũ trước.
3. **Cách test**: ⚡ Nhanh · 🧭 Như tester (`mode: explore` — tự bấm khắp app, bỏ qua nút Xoá/Đăng xuất/Mua/Thanh toán/Gửi) · 🔁 Dùng nhiều lần (`mode: endurance`, `cycles`, `events` — theo dõi RAM rò, mở chậm dần, văng).
4. Chọn app bằng **lưới icon thật** (chạm, hoặc giữ & kéo thả xuống thanh Test).
5. Mỗi lượt Nhanh: khởi động · còn chạy · ảnh chụp · giao diện · về nền & mở lại · xoay ngang · (bấm thử nhẹ) · crash/ANR · RAM · phiên bản/SDK/dung lượng/quyền.

Trong kịch bản YAML dùng `type: android`:
```yaml
- name: App mở ổn định
  type: android
  package: com.ten.app
  maxStartMs: 8000
  expectText: "Đăng nhập"
  explore: true
```


TestHub điều khiển mobile qua `type: shell` (gọi adb/maestro/appium) + `type: visual` để so ảnh màn hình native. Thiết bị/emulator nối vào **máy chạy engine** (`adb devices` phải thấy).

> Chỉ test app **bạn có quyền test** — bản internal/closed của chính bạn trên Play Console / TestFlight, hoặc APK bạn có. Đây là kiểm thử chức năng, không phá app.

## App tải từ store (closed testing — "test kín")

1. Trên Play Console: build lên track **Internal/Closed testing** → tải APK/AAB (hoặc dùng bundletool ra APK).
2. Cài vào emulator/thiết bị: `adb install -r -t app.apk`.
3. Viết suite như dưới.

## Mẫu adb (có trong `projects/android-app/mobile.yaml`)

```yaml
- name: Cài & mở app
  type: shell
  steps:
    - cmd: { run: "adb install -r -t ./app-internal.apk", stdoutContains: "Success", timeout: 120000 }
    - cmd: { run: "adb shell am start -n com.ban.app/.MainActivity", stdoutContains: "Starting" }
    - cmd: { run: "adb shell pidof com.ban.app", exitCode: 0 }         # app còn sống

- name: Màn hình chính còn element (không crash)
  type: shell
  steps:
    - cmd: { run: "adb exec-out uiautomator dump /dev/tty", stdoutContains: "Đăng nhập" }
    - cmd: { run: "adb logcat -d -b crash", stderrContains: "" }       # assert KHÔNG có crash của bạn
```

## Visual-diff cho màn hình native

```yaml
- name: Màn hình chính khớp baseline
  type: visual
  capture: "adb exec-out screencap -p"     # lệnh ghi PNG ra stdout
  baseline: mobile-home.png
  threshold: 0.01
```

## Maestro (flow cao cấp hơn)

```yaml
- name: Flow đăng nhập (maestro)
  type: shell
  steps:
    - cmd: { run: "maestro test flows/login.yaml", exitCode: 0, timeout: 180000 }
```

## Appium (cross-platform, iOS + Android)

Chạy Appium server riêng, rồi gọi script client:
```yaml
- cmd: { run: "node appium/login.test.js", exitCode: 0 }
```
iOS cần máy Mac + Xcode; Android cần SDK platform-tools (`adb`) trong PATH của máy chạy engine.
