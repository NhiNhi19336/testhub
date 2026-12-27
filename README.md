# TestHub

Mình làm TestHub vì lười. Mỗi lần ra bản mới lại phải mở từng trang, bấm từng nút, cài lại app lên điện thoại rồi ngồi xem nó có văng không. Làm vài lần thấy mỏi tay quá nên mình gom hết vào một chỗ, để máy làm thay.

Code viết theo kiểu vibe, chạy được là mình vui rồi. Ai thấy có ích thì cứ tải về dùng, đọc tham khảo, không cần hỏi.

## Nó làm được gì

Với web, bạn dán link vào là nó mở trang, đọc tiêu đề, đo tốc độ, xem header bảo mật rồi chụp màn hình lại. Muốn biết trang hiển thị trên iPhone, Galaxy, iPad hay máy tính ra sao thì chọn máy để nó giả lập, có kiểm luôn trang có bị tràn ngang không. Có sẵn file `.html` hay bản build nén `.zip`, `.tgz` thì ném vào cũng được.

Với app Android, nó hiện đúng icon các app trong máy để bạn chọn. Có ba cách test. Nhanh là mở app, xoay màn hình, cho về nền rồi mở lại, xem có văng không. Như tester là tự đi khắp app, bấm từng nút, gõ thử vào ô nhập, nhưng né mấy nút kiểu xoá, thanh toán, đăng xuất. Dùng nhiều lần là mở đi mở lại hàng chục vòng để bắt app rò RAM hoặc chậm dần. Có file `.apk`, `.apks`, `.xapk`, `.apkm` hay `.aab` thì ném vào, nó cài rồi test luôn.

Phần test app chạy được ngay trên điện thoại nhờ Shizuku, không cần máy tính. Có máy tính thì cắm nhiều điện thoại hoặc mở thêm máy ảo, bấm một lần là chạy cùng lúc trên tất cả. Muốn thử nhiều tài khoản hay nhiều trạng thái của cùng một app thì bấm Nhân bản, mỗi bản sao có dữ liệu riêng.

Ai quen viết kịch bản thì có YAML: web, API, app, so ảnh, kiểm database, chạy lệnh shell, tự viết plugin. Không muốn tạo file thì dán thẳng kịch bản vào ô là chạy.

Phần mình thích nhất là quét nhiều site cùng lúc. Công ty có cả chục site đại lý, mỗi cấp đặt tên một kiểu. Nó đi qua từng site, xem có đúng tên thương hiệu, tên đại lý không, giá niêm yết lệch bao nhiêu phần trăm so với giá chuẩn, khuyến mãi nào hết hạn rồi mà chưa gỡ, có logo không, link nào hỏng, SSL còn mấy ngày. Lần sau quét lại, nó cho biết chỗ nào đã đổi. Kết quả xuất ra CSV để mở bằng Excel.

Còn lại là mấy thứ cho người quản lý: hẹn giờ chạy tự động theo ngày, tuần, tháng; có lỗi thì báo qua Telegram, Slack, Discord hoặc webhook; trang tổng quan có biểu đồ và danh sách chỗ hay lỗi nhất; xuất báo cáo PDF, có thể tự gửi mỗi sáng thứ hai; tạo tài khoản cho từng người với quyền quản trị, tester hoặc chỉ xem.

## Tải về

> **Ai đã tải bản máy tính 1.0.0 thì nên thay bằng bản mới.** Bản 1.0.0 có lỗ bảo mật: tài khoản chỉ xem lấy được token Telegram và mã băm mật khẩu đã lưu, tài khoản tester đọc được file bất kỳ trên máy chạy server và chạy được lệnh trên điện thoại đang cắm. Từ bản 1.0.1 đã vá, và kể cả khi đặt mật khẩu thì mặc định vẫn chỉ nghe trên chính máy đó (muốn mở ra mạng phải ghi rõ `HOST=0.0.0.0`). Giải nén bản mới ra thư mục khác rồi chép `projects/` và `reports/` cũ sang là giữ được kịch bản và lịch sử.

Mọi thứ nằm trong thư mục [`downloads`](downloads):

- [`TestHub-1.0.0-build2005.apk`](downloads/TestHub-1.0.0-build2005.apk) là bản Android mình build sẵn để dự phòng. Bản này build sớm nên chưa có mấy tính năng mới nhất. Muốn đủ thì build lại từ gói mobile bên dưới.
- [`testhub-1.1.0.zip`](downloads/testhub-1.1.0.zip) là bản cho máy tính, chạy được trên Windows, Mac, Linux. Giải nén rồi bấm đúp `TestHub-Server`.
- [`testhub-mobile-1.0.0.zip`](downloads/testhub-mobile-1.0.0.zip) là gói để build APK hoặc AAB bằng Capacitor 8, có kèm plugin Shizuku. Bản [`lite`](downloads/testhub-mobile-lite-1.0.0.zip) thì không có plugin.
- [`testhub-store-1.0.0.zip`](downloads/testhub-store-1.0.0.zip) là ảnh, mô tả và trang chính sách quyền riêng tư để đưa lên Google Play.

## Chạy thử

Máy tính cần Node 22 trở lên. Giải nén bản cho máy tính rồi chạy:

```bash
node start-server.js
```

Hoặc bấm đúp `TestHub-Server.bat` trên Windows, `.command` trên Mac, `.sh` trên Linux. Ai dùng Docker thì `docker compose up -d`, nhớ đặt `TESTHUB_TOKEN` làm mật khẩu.

Trên điện thoại, mở app sẽ thấy ba lựa chọn: test ngay trên máy, nối với máy chủ, hoặc xem thử bằng dữ liệu mẫu.

Hướng dẫn kỹ hơn nằm trong thư mục [`docs`](docs), đánh số từ 01 đến 13.

## Trong repo có gì

Thư mục gốc là phần máy chủ: `src` viết bằng Node, `public` là giao diện, `bin` có mấy công cụ viết bằng Rust và Go, `py` để xuất báo cáo, cùng file chạy và cấu hình Docker. `mobile` là gói app, `native` là plugin Android viết bằng Java, `store` là nội dung cho Google Play.

## Một lời nhắn

Chỉ test app và site của bạn, hoặc của người đã cho phép. Mình làm cái này để kiểm thử, không phải để tấn công, làm sập server hay buff lượt xem.

Có dùng lại của người khác: phông chữ Inter, Space Grotesk, JetBrains Mono (giấy phép SIL OFL), js-yaml, cheerio, app-info-parser, Capacitor (MIT), Shizuku API và Playwright (Apache 2.0). Cảm ơn mọi người.

## Viết cùng

Viết cùng Claude của Anthropic. Nói thật thì Claude gánh khoảng 90% phần code. Mình lo 10% còn lại: nghĩ xem muốn có gì, chê chỗ nào xấu, rồi bắt sửa tới khi vừa ý thì thôi.
