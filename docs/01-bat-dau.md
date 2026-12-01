# 01 · Bắt đầu

## Cách dễ nhất: bấm đúp (máy cũ cũng chạy được)

| Máy | Bấm đúp |
|-----|---------|
| Windows 10/11 | `TestHub-Server.bat` (chưa có Node.js thì nó tự cài qua winget) |
| macOS | `TestHub-Server.command` (lần đầu bị chặn: chuột phải → Open → Open) |
| Linux | `TestHub-Server.sh` |

Lần đầu nó tự cài thư viện + Chromium + cloudflared (vài phút). Xong cửa sổ hiện **Link + Mật khẩu + mã QR**:
- **App điện thoại**: dán Link + Mật khẩu — hoặc dán nguyên *link nhanh* (`...#k=...`) vào ô server, bỏ trống mật khẩu.
- **Quét QR bằng camera**: vào thẳng bản web, tự đăng nhập.
- Thông tin cũng ghi vào `ket-noi.txt`; mật khẩu lưu ở `mat-khau.txt` (dùng lại mỗi lần).

Lưu ý: link `trycloudflare.com` **đổi mỗi lần bật lại** → dán link mới vào app (nút ⚙). Đóng cửa sổ = tắt server.
Máy yếu: engine tự xếp hàng, mỗi lần chạy 1 lượt test. Chỉ dùng trên máy đó, không mở ra Internet: `TH_NO_TUNNEL=1`.

## Cài

```bash
npm install
npm run build:native          # build binary Rust + Go cho MÁY NÀY (tuỳ chọn, xem doc 10)
npx playwright install chromium   # nếu Playwright báo thiếu browser
./run.sh                      # → http://localhost:4300   (Windows: npm start)
```

Không build:native cũng chạy — engine tự dùng fallback thuần Node (xem [10](10-da-nen-tang.md)).

## Chạy thử ngay

```bash
node demo/target-app.js       # app giả lập ở http://localhost:4399
```
Mở http://localhost:4300 → tab **Kịch bản** → chọn `suite.yaml` → **Chạy**.

## 3 cách chạy

1. **Quick Test** — dán URL, bấm *Test ngay*. Không cần viết gì. Mở trang, kiểm render, đọc tiêu đề, đo HTTP, chụp màn hình.
2. **Kịch bản** — chọn bộ YAML trong `projects/`, tick case cần chạy, đặt số lượt/timeout, Chạy.
3. **CLI** (cho CI):
   ```bash
   node -e "import('./src/orchestrator.js').then(m=>m.runSuite(m.loadSuite('projects/demo-shop/suite.yaml'),()=>{}))"
   ```

## Cấu hình lần chạy (UI)

- **Số lượt chạy** — lặp N lần để bắt test *flaky* (lúc đạt lúc lỗi).
- **Timeout / bước** — giây tối đa cho mỗi bước.
- **Dừng khi gặp lỗi đầu tiên** — thoát ngay khi có case lỗi.

## Kết quả

Live trên UI + file trong `reports/<suite>/<timestamp>/`:
- `_report/report.html` — xem bằng mắt.
- `_report/report.junit.xml` — cho CI ([06](06-ci.md)).
- ảnh chụp / diff của từng case.

## Cổng

Mặc định `4300`. Đổi: `PORT=8080 ./run.sh`.

## Ô dán chung (tab ⚡ Web)

- **Link web / API** → test web. Thiếu `https://` thì tự thêm.
- **Link Play** (`play.google.com/store/apps/details?id=…`, `…/apps/testing/…`), `market://…` hoặc **tên gói** app đã cài → tự sang tab 📱 App và test app đó. Chưa cài → hiện nút cài từ Play.
- **Giả lập máy** (máy chủ): bấm chọn iPhone 15 · iPhone SE · Galaxy S24 · Galaxy A55 · Pixel 7 · iPad Mini · iPad Pro 11 · Galaxy Tab S9 · PC. Mỗi model chạy 1 case riêng: đúng kích thước màn, tỉ lệ điểm ảnh, cảm ứng, user-agent → mở trang, **kiểm tràn ngang**, chụp màn hình.
- Trong YAML: thêm `device: "iPhone 15"` vào case `type: web` (tên theo danh sách thiết bị của Playwright) và bước `- noOverflow: true`.

## ⏰ Hẹn giờ chạy tự động (tab 🕘 Lịch sử)

Chạy trên **máy chủ** (PC/laptop để bật). Điện thoại nối máy chủ thì xem/tạo/tắt lịch được.

| Lặp | Ví dụ |
|-----|-------|
| Một lần | 02/12 10:00 |
| Mỗi N phút | ≥ 30 phút (kiểm thử định kỳ, không chạy dồn) |
| Hằng ngày | 08:00 |
| Hằng tuần | T2, T6 · 07:45 |
| Hằng tháng | ngày 31 · 08:00 (tháng ngắn → ngày cuối tháng) |

Chạy gì: **Web** (link + các máy giả lập đang chọn) · **Kịch bản** · **App Android** (cách test đang chọn, trên **mọi máy đang nối** lúc đến giờ). Mỗi lịch có *Lượt mỗi lần*, nút **▶ Chạy ngay**, **Tắt/Bật**, **✕**. Kết quả vào Lịch sử như lần chạy tay. Lưu ở `reports/_schedules.json`.
