# 08 · Đóng gói thành app (PWA · APK · desktop)

TestHub gồm 2 phần: **engine** (Node server + binary, chạy trên PC/server) và **UI** (web, đã chuẩn PWA). App mobile/desktop là **vỏ UI** trỏ về engine — engine không chạy trong điện thoại.

## 1. PWA (nhanh nhất — cài như app, không qua store)

UI đã có `manifest.webmanifest` + icon (192/512/maskable) + apple-touch-icon.
- Mở engine qua **HTTPS** (bắt buộc để cài PWA — xem mục HTTPS dưới).
- Chrome/Edge (Android, desktop): menu → *Cài đặt ứng dụng*. iOS Safari: *Thêm vào MH chính*.

## 2. APK + AAB (dùng trên điện thoại / lên Play Store)

Android không chạy được engine (Playwright, adb, Rust/Go, Python), nên app điện thoại = **vỏ mở engine qua HTTPS**. Mọi máy (điện thoại, PC, tablet) vào chung 1 engine, chung kịch bản và lịch sử.

### Bước 1 — Đưa engine lên mạng (chọn 1)

**A. VPS / server có Docker** (bền, nên dùng):
```bash
unzip testhub-1.0.1.zip && cd testhub
echo "TESTHUB_TOKEN=$(openssl rand -hex 16)" > .env   # mật khẩu ngẫu nhiên, giữ kín file .env
docker compose up -d                 # engine ở cổng 4300, chỉ nghe trên chính máy này
```
Đặt sau Caddy/Nginx có HTTPS (Caddy tự cấp chứng chỉ: `testhub.ten-mien.com { reverse_proxy localhost:4300 }`).

**B. PC ở nhà + tunnel** (miễn phí, PC phải bật):
```bash
TESTHUB_TOKEN="$(openssl rand -hex 16)" ./run.sh   # mặc định chỉ nghe trên máy này, ra ngoài qua tunnel
cloudflared tunnel --url http://localhost:4300    # in ra link https://xxx.trycloudflare.com
```
Link trycloudflare đổi mỗi lần chạy → làm APK thì dùng *named tunnel* + tên miền cố định.

> **Bắt buộc đặt `TESTHUB_TOKEN`** (mật khẩu). Server từ chối mở ra mạng nếu thiếu, hoặc nếu mật khẩu ngắn hơn 12 ký tự hay còn là mật khẩu mẫu, vì ai vào được là chạy được test trên máy bạn. Đăng nhập 1 lần, nhớ 30 ngày.
>
> Mặc định server chỉ nghe trên chính máy này (`127.0.0.1`), kể cả khi đã đặt mật khẩu. Muốn máy khác trong mạng vào thẳng thì phải ghi rõ `HOST=0.0.0.0` (cùng mật khẩu ≥ 12 ký tự).

### Bước 2 — Tạo APK + AAB (PWABuilder, không cần cài gì)

1. Vào **pwabuilder.com** → dán `https://testhub.ten-mien.com` → *Start*.
2. *Package for stores* → **Android** → điền Package ID (vd `com.ban.testhub`) → *Generate*.
3. Tải zip về, trong đó có:
   - `*.apk` — cài thẳng vào điện thoại để dùng/test.
   - `*.aab` — nộp lên Google Play Console.
   - `assetlinks.json` + `signing.keystore` (**giữ kỹ keystore**, mất là không cập nhật app được nữa).

Dùng dòng lệnh thay PWABuilder: `npm i -g @bubblewrap/cli` → `bubblewrap init --manifest=https://testhub.ten-mien.com/manifest.webmanifest` → `bubblewrap build` (ra cả `.apk` và `.aab`).

### Bước 3 — Gắn assetlinks (để app không hiện thanh địa chỉ)

Chép `assetlinks.json` vào `public/.well-known/assetlinks.json` của engine (Docker: bỏ comment dòng mount trong `docker-compose.yml`). Kiểm: mở `https://testhub.ten-mien.com/.well-known/assetlinks.json` thấy nội dung là xong.

### Đã sẵn trong gói

manifest + icon 192/512/maskable + apple-touch-icon + service worker + màn đăng nhập + chặn dò mật khẩu (10 lần/phút).

## 2b. Dùng workflow build APK/AAB riêng của bạn (repo private)

`npm run release` sinh 3 file:

| File | Dùng làm gì |
|------|-------------|
| `testhub-mobile-1.0.0.zip` | **Đủ tính năng** — up lên repo build → chạy workflow **"có plugin"** (APK: *4 - Build APK (có plugin)* · AAB: *3 - Build AAB (có plugin)*). Gồm `www/index.html` (1 file tự chứa) + `android-res/` (icon, ảnh chờ) + `plugins/capacitor-testhub-shell-1.0.0.tgz` (test app ngay trên điện thoại qua Shizuku) + `build.json` |
| `testhub-mobile-lite-1.0.0.zip` | Dự phòng nếu build plugin lỗi: như trên nhưng **không** plugin (vẫn có web/API trên máy, nối máy chủ, Demo) |
| `testhub-1.0.0.tgz` | Engine — chạy trên PC/VPS (Docker), **không** đưa vào APK |
| `testhub-store-1.0.0.zip` | Trang Play: `feature-graphic.jpg` 1024×500, 4 ảnh `screenshots/` 1080×1920, `privacy.html` |

Workflow "có plugin" đọc `build.json` → `npm i ../tmp/plugins/capacitor-testhub-shell-1.0.0.tgz` → `cap sync` tự gộp plugin + manifest (Shizuku provider, `<queries>`, dịch vụ tiền cảnh). Không cần sửa workflow. Build lỗi ở bước Gradle → gửi log, tạm dùng bản lite.

Mở app lần đầu → 3 lựa chọn: **📱 Test ngay trên máy này** (không khoá; web/API + app qua Shizuku) · **🔐 Nối máy chủ TestHub** (địa chỉ HTTPS + mật khẩu `TESTHUB_TOKEN`) · **Xem thử (Demo)**. Nút ⚙ để đổi.

Mã nguồn plugin: `native/capacitor-testhub-shell/` (Java, Shizuku 13.1.5). Đã kiểm biên dịch Java với framework Android 16 + Shizuku thật và chạy thử `cap add/sync` nhận plugin.

Trang `privacy.html`: điền email ở 2 chỗ đánh dấu đỏ, host như trang quyền riêng tư của các app trước, dán link vào Play Console.

## 3. Desktop (Windows/Mac/Linux)

Đóng cả engine + UI vào 1 app:
- **Tauri** (nhẹ): dùng Rust sidecar chạy `node src/server.js`, cửa sổ webview mở `localhost:4300`.
- **Electron** (dễ): `main.js` spawn server rồi `win.loadURL('http://localhost:4300')`.

Phác Electron:
```js
const { app, BrowserWindow } = require('electron');
const { spawn } = require('child_process');
app.whenReady().then(() => {
  spawn(process.execPath, ['src/server.js'], { env: { ...process.env, PORT: '4300' } });
  const w = new BrowserWindow({ width: 1200, height: 800 });
  setTimeout(() => w.loadURL('http://localhost:4300'), 1200);
});
```

## HTTPS cho engine (cần cho PWA/APK)

- Dev/thử: `ngrok http 4300` hoặc `cloudflared tunnel` → ra URL HTTPS công khai.
- Thật: đặt engine sau Nginx/Caddy có TLS, hoặc deploy lên VPS/Cloud Run.

## Nguồn tham khảo

- [web.dev — Using a PWA in your Android app](https://web.dev/articles/using-a-pwa-in-your-android-app)
- [Chrome — Trusted Web Activity quick start](https://developer.chrome.com/docs/android/trusted-web-activity/quick-start)
- [@bubblewrap/cli (npm)](https://www.npmjs.com/package/@bubblewrap/cli)
- [Bubblewrap hướng dẫn — thinktecture](https://www.thinktecture.com/en/pwa/twa-bubblewrap)
