# capacitor-testhub-shell

Plugin Capacitor (Android) cho TestHub: **test app khác ngay trên điện thoại, không cần máy tính**, nhờ [Shizuku](https://shizuku.rikka.app/).

| Hàm | Việc |
|-----|------|
| `status()` | `{installed, running, granted, old, version, sdk, model, self, home}` |
| `requestPermission()` | hỏi quyền Shizuku → `{granted}` |
| `exec({cmd, timeout=60000, as='text'|'b64'|'jpeg', maxWidth=720})` | chạy `sh -c cmd` với quyền shell (uid 2000) → `{code, out, err, timedOut, ms}`; `as:'jpeg'` đổi PNG (screencap) thành ảnh JPEG nhỏ dạng data URI |
| `listApps({icons=true, size=96})` | app có biểu tượng trên màn hình chính → `{apps:[{package, label, system, icon}]}` |
| `keepAlive({on, text})` | dịch vụ tiền cảnh `specialUse`: giữ phiên test khi app đang test ở phía trước |

- Thư viện: `dev.rikka.shizuku:api/provider:13.1.5` (Maven Central). `newProcess` gọi qua reflection (đã giữ tên trong `proguard-rules.pro`).
- Manifest tự gộp: provider Shizuku, `<queries>` (Shizuku + intent LAUNCHER — **không** dùng `QUERY_ALL_PACKAGES`), `FOREGROUND_SERVICE(_SPECIAL_USE)`, `POST_NOTIFICATIONS`.
- Đã kiểm biên dịch Java với Android 16 framework + Shizuku 13.1.5; build Gradle thật chạy trên workflow GitHub Actions.
