# 07 · Bảo vệ mã nguồn (chống trộm)

Nguyên tắc: **giữ source sạch để maintain, chỉ làm khó đọc bản ship**. Viết tay code rối là tự hại (bạn còn phải sửa, đưa lên store).

```bash
npm run protect   # tạo dist/  (đã obfuscate)
npm run pack      # -> testhub-1.0.0.tgz  (kèm run.sh + icon)
```

> Các lệnh `npm run protect`, `pack`, `release` và `build/protect.js` nằm trong bản mã gốc của mình, không có trong repo này. Repo này chỉ chứa bản đã build.

## Các lớp

| Thành phần | Lớp bảo vệ | Công cụ |
|------------|-----------|---------|
| `public/app.js` — gửi về **mọi trình duyệt**, bề mặt leak thật | control-flow flattening, string-array (base64), dead-code, self-defending, đổi tên hex, tách chuỗi | javascript-obfuscator |
| `public/th-android.js` — lõi test Android dùng chung (trình duyệt + máy chủ) | control-flow flattening, string-array (base64), đổi tên hex, tách chuỗi (không self-defending vì chạy cả trong Node) | javascript-obfuscator |
| plugin `capacitor-testhub-shell` (Java) | R8 khi build release nếu workflow bật minify; giữ tên lớp Shizuku bằng `proguard-rules.pro` | Gradle |
| `src/**` (server Node) | minify + mangle tên biến (vẫn chạy) | terser |
| `th-probe` (Rust), `th-mock` (Go) | compile sẵn, strip symbol — chỉ còn binary | `-s -w` / `strip=true` |
| `th_report.py` | byte-compile, ship `.pyc` | `python -m compileall -b` |

## Vì sao không viết tay code rối

- Obfuscate bằng công cụ: **chạy lại được** mỗi lần build, nguồn vẫn đọc/maintain được.
- `dist/` đã test chạy y hệt bản gốc (7 luồng pass) — obfuscate không làm hỏng.

## Giới hạn (nói thẳng)

- JS obfuscate **làm khó đọc**, không phải mã hoá tuyệt đối — người quyết tâm vẫn phân tích được. Nó chặn copy-dán nhanh, không chặn reverse-engineer chuyên nghiệp.
- Logic nhạy cảm thật sự → để ở **server** (chỉ trả kết quả), đừng đẩy xuống client.
- Binary Rust/Go khó đọc hơn JS nhiều; muốn giấu logic quan trọng, viết nó bằng Rust/Go.

## Chỉnh mức obfuscate

Sửa `build/protect.js` — tăng/giảm `controlFlowFlatteningThreshold`, `deadCodeInjectionThreshold`, `stringArrayThreshold` (cao hơn = khó đọc hơn, chạy chậm hơn chút).
