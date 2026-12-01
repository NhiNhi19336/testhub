# 04 · Visual-diff & DB assert

## Visual-diff

Chụp ảnh → so **từng pixel** với baseline. Lần đầu không có baseline → tạo baseline, pass. Lần sau → so, lệch quá ngưỡng thì fail.

```yaml
- name: Giao diện trang chủ không đổi
  type: visual
  target: https://app.com          # nguồn 1: trình duyệt
  selector: "#main"                # (tuỳ chọn) chỉ chụp 1 vùng
  baseline: home.png               # lưu ở projects/<project>/baseline/
  threshold: 0.01                  # lệch tối đa 1% pixel (mặc định)
  steps: [ ... ]                   # (tuỳ chọn) đăng nhập trước khi chụp
```

Nguồn ảnh khác:
```yaml
  capture: "adb exec-out screencap -p"   # nguồn 2: lệnh ghi PNG ra stdout (mobile)
  imageFile: "./shots/x.png"             # nguồn 3: file PNG có sẵn
```

- Cập nhật baseline khi UI đổi có chủ đích: thêm `updateBaseline: true` chạy 1 lần, rồi bỏ.
- Kết quả lưu `diff.png` + `current.png` trong thư mục report của case.

## DB assert

Chạy 1 câu query (nên là SELECT), assert trên kết quả.

```yaml
- name: Có đúng 3 đơn
  type: db
  db:
    driver: sqlite               # sqlite | pg | mysql
    dsn: ./data.sqlite           # sqlite: đường dẫn file; pg/mysql: chuỗi kết nối
    query: "SELECT count(*) AS c FROM orders"
  assert:
    - rowCount: { min: 1, max: 100 }          # hoặc rowCount: 3
    - value: { column: c, equals: 3 }          # cột ở dòng đầu; hoặc contains
    - jsonPath: { path: "rows[0].c", equals: 3 }
```

### Driver

| driver | cài | dsn |
|--------|-----|-----|
| sqlite | sẵn (Node ≥ 22.5) | `./data.sqlite` |
| pg | `npm i pg` | `postgres://user:pass@host:5432/db` |
| mysql | `npm i mysql2` | `mysql://user:pass@host:3306/db` |

### Neon (Postgres serverless)

Dùng `driver: pg` + chuỗi kết nối Neon (có `?sslmode=require`):
```yaml
db:
  driver: pg
  dsn: "postgresql://user:pass@ep-xxx.ap-southeast-1.aws.neon.tech/db?sslmode=require"
  query: "SELECT count(*) AS c FROM users"
```
TestHub **không** cần Neon cho bản thân nó — chỉ nối khi app bạn test dùng Neon.
