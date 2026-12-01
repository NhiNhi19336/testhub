# 12 · Nhiều site · hệ thống đại lý (quét & giám sát)

Tab ⚡ Web → **🏢 Nhiều site · hệ thống đại lý**. Chạy trên **máy chủ PC/laptop** (đủ: có kiểm SSL) và **app điện thoại** (máy này: quét thật, lưu mốc trong máy).

## Danh sách site
Mỗi dòng: `domain | cấp | tên đại lý` (cấp, tên tuỳ chọn). Dòng `# Cấp 2` = nhóm cho các dòng dưới.
```
# Cấp 1
dailyhanoi.vn | | Đại lý Hà Nội
dailyhcm.vn   | | Đại lý Sài Gòn
# Cấp 2
shop-abc.com.vn | | Cửa hàng ABC
```

## Quy tắc (chung cho mọi site)
| Ô | Ý nghĩa |
|---|---------|
| Tên thương hiệu | ít nhất 1 tên phải xuất hiện (vd `ABC, ABC Việt Nam` — đại lý viết khác nhau vẫn nhận) |
| Tên đại lý | cột 3 mỗi dòng — site phải có đúng tên này |
| Chữ bắt buộc | vd `Hotline, Bảo hành` |
| Chữ cấm | vd `giá sốc, hàng nhái` — báo trang nào dính |
| Lấy dữ liệu | mỗi dòng `tên = CSS selector`, vd `Giá = .price`, `Địa chỉ = .address` |
| Trang tối đa / site | 1–100 (mặc định 15) |

## Mỗi site được kiểm
trang chủ · số trang quét · tốc độ (trang >3s) · **link hỏng** (404/500) · thương hiệu · tên đại lý · chữ bắt buộc/cấm · **số ĐT, email** · dữ liệu theo selector · **SSL còn bao nhiêu ngày** (máy chủ; <15 ngày → lỗi) · HTTPS · **so với lần quét trước**: tiêu đề, số ĐT, giá/trường, trang mới/mất.

Kết quả: thẻ từng site + **bảng tổng hợp theo cấp** + **⬇ Tải CSV** (mở bằng Excel/Google Sheets; trên điện thoại mở menu Chia sẻ).

## Hẹn giờ
Tab 🕘 Lịch sử → ⏰ → *Chạy gì: Nhiều site* → lấy cấu hình hiện tại ở tab Web. Vd quét 06:30 hằng ngày để biết đại lý nào đổi giá / hỏng link / sắp hết SSL.

## Trong kịch bản YAML
```yaml
- name: Đại lý Hà Nội
  type: site
  site: { url: dailyhanoi.vn, level: "Cấp 1", name: "Đại lý Hà Nội" }
  rules: { brand: [ABC], must: [Hotline], forbid: ["giá sốc"], fields: [{ name: Giá, sel: ".price" }], maxPages: 15 }
```
API: `POST /api/sites` `{ "sites": "<danh sách như trên>", "rules": { ... } }`.

## Lịch sự với site
Bot `TestHubBot` tôn trọng `robots.txt` (Disallow/Allow, Crawl-delay), chỉ đi trong cùng tên miền, nghỉ ≥ 0,4s giữa các trang, bỏ qua ảnh/PDF/file tải. Mốc so sánh lưu ở `reports/_snap/` (máy chủ) hoặc trong điện thoại.

> Chỉ quét site của doanh nghiệp/đại lý bạn quản lý hoặc được phép. Site có trang đăng nhập/ chống bot thì TestHub không vượt qua.
