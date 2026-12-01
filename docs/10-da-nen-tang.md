# 10 · Chạy mọi máy (Windows · macOS · Linux)

Engine chạy ở đâu có **Node ≥ 22**. Phần native (Rust/Go) chỉ là **tăng tốc** — thiếu thì tự fallback thuần Node, tính năng không mất.

## Cách engine chọn "động cơ"

| Chức năng | Native (nhanh) | Fallback (mọi máy) |
|-----------|----------------|--------------------|
| Pre-flight dò target | `th-probe` (Rust) | `src/probe.js` (Node) |
| Backend giả lập | `th-mock` (Go) | `src/mock.js` (Node) |
| Report | — | `th_report` (Python)¹ |

Engine tìm `bin/th-probe-<os>-<arch>` / `bin/th-mock-<os>-<arch>` khớp máy; không thấy → dùng Node. Event `preflight`/`mock` có field `engine: "rust"|"go"|"node"` cho biết đang dùng cái nào.

¹ Report cần `python3` trong PATH. Không có Python → vẫn chạy test, chỉ thiếu file report HTML/JUnit (kết quả live + lịch sử vẫn đủ).

## Gói ship sẵn gì

`npm run pack` nhúng:
- `th-mock` cross-compile đủ 6 nền tảng: linux/darwin/win32 × x64/arm64 → **mock chạy native mọi máy ngay**.
- `th-probe` bản của máy đóng gói (vd Linux) → máy khác dùng fallback Node (vẫn chạy).

## Muốn native đầy đủ trên máy của bạn

```bash
npm run build:native     # build th-probe (Rust) + th-mock (Go) cho MÁY NÀY
# cần: Rust (cargo) + Go. Thiếu toolchain -> bỏ qua, fallback Node lo.
```
Ép dùng fallback Node để test: `TH_FORCE_NODE=1 ./run.sh`.

## Điện thoại / máy yếu

- UI responsive, chạy tốt trên điện thoại (xem qua trình duyệt hoặc PWA/APK — [08](08-build-app.md)).
- Engine nên đặt trên PC/server; điện thoại chỉ mở UI.
- App nặng cần máy khoẻ để test mượt — đó là giới hạn của máy test, không phải của TestHub.

## Node bản cũ

- `node:sqlite` cần Node ≥ 22.5. Thấp hơn → loại `db` sqlite báo rõ, dùng `pg`/`mysql` thay thế.
- Mọi phần khác chạy từ Node 22.
