# 02 · Viết kịch bản (YAML)

File đặt trong `projects/<tên-project>/*.yaml`. Khung:

```yaml
name: tên hiển thị
mocks: [ ... ]        # tuỳ chọn, xem doc 05
cases:
  - name: ...
    type: web | api | shell | visual | db | <plugin>
    ...
```

## web (Playwright — trình duyệt thật)

```yaml
- name: Đăng nhập
  type: web
  target: https://app.com          # dùng cho pre-flight
  steps:
    - goto: https://app.com/login            # hoặc { url, waitUntil, timeout }
    - fill: { selector: "#user", value: "demo" }
    - type: { selector: "#q", value: "áo", delay: 30 }
    - click: "#submit"                        # hoặc { selector, timeout }
    - press: { selector: "#q", key: "Enter" }
    - select: { selector: "#sort", value: "price" }
    - waitFor: { selector: "#list", state: visible, timeout: 10000 }
    - waitMs: 500
    - assertText: { selector: "h1", contains: "Welcome" }   # hoặc equals
    - assertVisible: "#cart"
    - assertTitle: { contains: "Shop" }
    - assertUrl: { contains: "/dashboard" }
    - screenshot: sau-login.png               # hoặc { name, fullPage: true }
```

## api (HTTP + assert)

```yaml
- name: Health
  type: api
  request: { method: GET, url: "https://app.com/api/health", headers: {}, body: {} }
  assert:
    - status: 200
    - maxMs: 1500
    - bodyContains: "ok"
    - header: { name: content-type, contains: application/json }
    - jsonPath: { path: "data.items[0].id", equals: 7 }   # hoặc contains
```

## shell (mobile/CLI/desktop)

```yaml
- name: Thiết bị
  type: shell
  steps:
    - cmd: { run: "adb devices", stdoutContains: "device" }
    - cmd: { run: "./build.sh", exitCode: 0, timeout: 120000, cwd: ".", env: { CI: "1" } }
    - cmd: { run: "grep -c ERROR log.txt", stderrContains: "" }
```

## visual (so ảnh với baseline) — xem [04](04-visual-db.md)
## db (assert dữ liệu) — xem [04](04-visual-db.md)

## Mẹo

- Thiếu `timeout` ở bước → dùng *Timeout / bước* đặt trên UI.
- Tên case là khoá để tick chọn trên UI — đặt rõ ràng, không trùng.
- Case lỗi: report ghi bước nào hỏng + thông điệp.

## ✍️ Dán kịch bản (tab 📋 Kịch bản → "Dán kịch bản")

Không cần tạo file: dán YAML → **Kiểm tra** (báo dòng:cột nếu sai) → **▶ Chạy**, hoặc đặt tên → **Lưu**. Nút **Mẫu** chèn ví dụ, **Lấy bộ đang chọn** nạp bộ có sẵn để sửa.

| Ở đâu | Lưu vào | Chạy được |
|------|---------|-----------|
| **Máy chủ (PC/laptop)** | `projects/da-dan/<tên>.yaml` (hiện trong danh sách, hẹn giờ được) | đủ mọi loại: web · api · android · visual · db · shell · plugin |
| **App điện thoại (máy này)** | trong điện thoại | **api** thật · **web** rút gọn (goto, assertTitle, assertText, assertUrl, assertVisible theo HTML gốc — không bấm/điền, không chạy JS) · **android** qua Shizuku. Loại khác → *bỏ qua*, chạy đủ trên PC |

An toàn: kịch bản có `shell` hoặc `capture` (chạy lệnh trên máy) **chỉ dán được ngay trên máy chạy server**; dán qua mạng/link chia sẻ bị chặn. Muốn chạy từ xa → lưu file vào `projects/` trên chính máy đó.

**Lỗi YAML hay gặp:** chuỗi có `[ ] : # ,` thì bọc nháy — `path: "items[0].name"`.
