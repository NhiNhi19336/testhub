# TestHub — polyglot QA runner

Công cụ chạy kịch bản kiểm thử **lên app khác**, cho nhiều tester dùng chung. Tester dán link hoặc viết YAML, bấm Chạy, xem kết quả live, nhận report HTML + JUnit XML cho CI. Kiểm thử **chức năng** — không phá, không dội tải.

## Làm được gì

| Loại | Dùng cho | Công nghệ |
|------|----------|-----------|
| **web** | app web (trình duyệt thật) | Playwright |
| **api** | REST/HTTP (status, jsonPath, độ trễ) | Node fetch |
| **shell** | **mobile** (adb/maestro/appium), CLI, desktop | spawn |
| **visual** | so ảnh giao diện với baseline (web + native) | pixelmatch |
| **db** | assert dữ liệu trong DB app | sqlite / pg / mysql |

Thêm: **Quick Test** (dán URL chạy ngay, khỏi viết YAML) · **mock backend** (Go, giả lập API khi chưa có backend) · **plugin** (tự thêm loại test) · chọn case bằng checkbox · số lượt lặp (bắt flaky) · timeout · dừng-khi-lỗi · lịch sử chạy. Chạy **mọi máy** (Windows/macOS/Linux) — có binary native thì nhanh, không thì fallback thuần Node.

## Tài liệu (thư mục `docs/`)

[01 Bắt đầu](docs/01-bat-dau.md) · [02 Viết kịch bản](docs/02-viet-kich-ban.md) · [03 Mobile](docs/03-mobile.md) · [04 Visual & DB](docs/04-visual-db.md) · [05 Mock](docs/05-mock.md) · [06 CI](docs/06-ci.md) · [07 Bảo vệ code](docs/07-bao-ve-code.md) · [08 Build app (PWA/APK/desktop)](docs/08-build-app.md) · [09 Plugin](docs/09-plugin.md) · [10 Đa nền tảng](docs/10-da-nen-tang.md)

## Kiến trúc đa ngôn ngữ (mỗi ngôn ngữ một việc nó giỏi)

- **Node + Playwright** — lõi: điều phối, chạy test, UI, stream live (SSE).
- **Rust** `th-probe` — binary native, pre-flight dò target sống + độ trễ.
- **Python** `th-report` — sinh `report.html` + `report.junit.xml`.
- **Go** `th-mock` — backend giả lập theo route, ghi log lần gọi để assert.

> Scala/Erlang không kèm: môi trường build không có toolchain, nhét vào chỉ màu mè. Thêm sau nếu thật cần một service riêng.

## Chạy

**Dễ nhất:** bấm đúp `TestHub-Server.bat` (Windows) / `.command` (Mac) / `.sh` (Linux) → hiện link + mật khẩu + QR cho điện thoại. Chi tiết: [docs/01](docs/01-bat-dau.md).

Hoặc bằng lệnh:

```bash
npm install
npm run build:native          # build binary Rust + Go (1 lần)
npx playwright install chromium   # nếu thiếu browser
./run.sh                      # → http://localhost:4300
```

Thử ngay với app mẫu đi kèm:
```bash
node demo/target-app.js       # app giả lập ở :4399
# mở http://localhost:4300 → tab Kịch bản → chọn suite → Chạy
```

## Viết kịch bản

File trong `projects/<tên>/*.yaml`. Ví dụ đủ 5 loại: xem `projects/demo-shop/` và `projects/android-app/mobile.yaml`.

```yaml
name: smoke
mocks:                         # (tùy chọn) bật backend giả trước khi chạy
  - port: 4501
    routes:
      - { method: GET, path: /api/user, status: 200, body: { name: "Lan" } }
cases:
  - name: Đăng nhập
    type: web
    target: https://app.com
    steps:
      - goto: https://app.com/login
      - fill: { selector: "#user", value: "demo" }
      - click: "#submit"
      - waitFor: "#dashboard"
      - assertText: { selector: "h1", contains: "Welcome" }
      - screenshot: sau-login.png

  - name: Giao diện không đổi
    type: visual
    target: https://app.com
    baseline: home.png         # lần đầu tạo baseline, lần sau so pixel
    threshold: 0.01

  - name: DB có 3 đơn
    type: db
    db: { driver: sqlite, dsn: ./data.sqlite, query: "SELECT count(*) c FROM orders" }
    assert: [ { value: { column: c, equals: 3 } } ]
```

## Test app mobile (đã cài, hoặc ném file .apk/.apks/.xapk/.apkm/.aab)

Được. Qua `type: shell` điều khiển **adb / maestro / appium** trên emulator hoặc thiết bị thật nối vào **máy chạy engine**. Chụp màn hình native bằng `adb exec-out screencap -p` rồi so baseline qua `type: visual` + `capture:`. Mẫu đầy đủ: `projects/android-app/mobile.yaml`. Bạn chỉ test app mình có quyền test (bản internal/closed của chính bạn).

## Dịch vụ ngoài

- **Neon / Postgres: không bắt buộc.** TestHub không giữ DB riêng (lịch sử lưu file JSON). `db` runner chỉ nối vào DB *của app bạn test* — nếu app dùng Neon thì `driver: pg` + chuỗi kết nối Neon.
- Không cần tài khoản/khóa nào để chạy.

## CI

`reports/.../report.junit.xml` nạp thẳng GitHub Actions / GitLab / Jenkins. Exit code ≠ 0 khi có case lỗi.

## Bảo vệ mã nguồn (chống trộm code)

Giữ source sạch để maintain, build bản ship đã làm khó đọc — nhiều lớp:

```bash
npm run protect   # tạo dist/
npm run pack      # -> testhub-1.0.0.tgz (có run.sh + icon)
```

| Thành phần | Cách bảo vệ |
|------------|-------------|
| `public/app.js` (gửi về mọi trình duyệt — bề mặt leak thật) | obfuscate mạnh: control-flow flatten, string-array base64, dead-code, self-defending, đổi tên hex |
| `src/**` (server) | minify + mangle tên biến (vẫn chạy) |
| `th-probe` (Rust), `th-mock` (Go) | compile sẵn, strip symbol — chỉ còn binary |
| `th_report.py` | ship `.pyc` byte-compiled |

Đây là công cụ chuẩn, **chạy lại được** mỗi lần build, khác với viết tay code rối (chỉ tự hại khi bạn đưa lên web/store). Bản `dist/` đã test chạy y hệt bản gốc.

## Đưa lên web / build APK

- `manifest.webmanifest` + icon đã sẵn → cài PWA ngay (Add to Home Screen).
- **APK**: engine (Playwright/Node) không chạy *trong* điện thoại. Mô hình đúng: APK là **vỏ UI** (TWA bọc PWA bằng Bubblewrap, hoặc WebView) trỏ về engine TestHub chạy trên **PC/server**. UI này đã chuẩn PWA cho bước đó. Desktop app thì bọc Tauri/Electron, lõi giữ nguyên.

## Phạm vi

Kiểm thử chức năng/hồi quy/smoke/visual trên app **bạn có quyền test**. Không phải công cụ tấn công, làm sập hay dội tải. Bạn tự chịu trách nhiệm target và lệnh shell mình viết.
