# 09 · Viết loại test riêng (plugin)

Thêm **loại test mới** mà không sửa lõi. Thả 1 file `.js` vào thư mục `plugins/`.

## Hợp đồng

```js
export const type = 'tên-loại';      // dùng làm "type:" trong YAML
export async function run(kase, emit, ctx) {
  // kase: object của case trong YAML
  // emit('step', { name, ok, info, ms })  -> hiện live trên UI
  // ctx.artifacts: thư mục lưu file của case (ảnh, log...)
  // trả về:
  return { steps: [ /* các step đã emit */ ], status: 'pass' | 'fail' | 'skip', error };
}
```

Engine tự nạp mọi plugin lúc khởi động; case có `type` khớp sẽ gọi plugin đó.

## Ví dụ (có sẵn: `plugins/http-header.js`)

Loại `header` — gọi URL, assert header phản hồi:

```yaml
- name: Có HSTS + đúng content-type
  type: header
  request: { url: "https://app.com", method: GET }
  assert:
    - { name: strict-transport-security, contains: max-age }
    - { name: content-type, contains: text/html }
```

## Ý tưởng plugin hữu ích

- `tcp` — mở socket host:port, assert kết nối trong X ms.
- `grpc` / `graphql` — gọi endpoint chuyên biệt.
- `lighthouse` — chạy Lighthouse, assert điểm performance ≥ N.
- `a11y` — chạy axe-core trên trang, assert không có lỗi nghiêm trọng.
- `ssl` — kiểm hạn chứng chỉ TLS còn > N ngày.

Mỗi cái chỉ ~30 dòng theo khuôn trên. Dùng thư viện ngoài: `npm i` rồi `import` trong file plugin.
