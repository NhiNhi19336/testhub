# 05 · Backend giả lập (mock)

Chưa có backend thật? Khai báo route giả trong suite — TestHub tự bật mock (binary Go `th-mock`, hoặc fallback Node) **trước** khi chạy case, tắt sau khi xong.

```yaml
name: test với backend giả
mocks:
  - port: 4501
    routes:
      - { method: GET,  path: /api/user,  status: 200, body: { id: 7, name: "Lan" } }
      - { method: POST, path: /api/order, status: 201, body: { orderId: "A-1001" }, delayMs: 120 }
      - { path: "/api/promo*",            status: 503, body: { error: "maintenance" } }   # * = khớp tiền tố
cases:
  - name: Lấy user
    type: api
    request: { url: "http://127.0.0.1:4501/api/user" }
    assert: [ { status: 200 }, { jsonPath: { path: name, equals: "Lan" } } ]
```

## Kiểm "app có gọi đúng API không"

Mock ghi lại mọi lần gọi. Lấy qua `/__mock/calls`:
```yaml
- name: App đã gọi backend 3 lần
  type: api
  request: { url: "http://127.0.0.1:4501/__mock/calls" }
  assert: [ { jsonPath: { path: count, equals: 3 } } ]
```
Pre-flight của TestHub không tính vào số đếm (bỏ qua theo User-Agent `th-probe`).

## Field của route

| field | mặc định | ý nghĩa |
|-------|----------|---------|
| method | khớp mọi method | GET/POST/... |
| path | — | đường dẫn; `...*` = khớp tiền tố |
| status | 200 | mã trả về |
| body | rỗng | JSON trả về |
| headers | — | header thêm |
| delayMs | 0 | trễ giả lập (test timeout/loading) |

Xoá log giữa các lần: `DELETE http://127.0.0.1:4501/__mock/calls`.
