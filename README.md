# Sổ tay Hoa ngữ B2

Mở `docs/index.html` trong Chrome hoặc Edge để học trên máy. Giữ PDF và thư mục `FILE NGHE B2` ở vị trí gốc cạnh thư mục `docs` để các liên kết mở đúng tệp. Có thể chọn lại tài liệu từ nút **Tài liệu của tôi**.

Website có 10 chương, 30 bài nhỏ và 528 mục từ vựng. Mốc trang bài tập và đáp án theo mục lục bản scan. Các bài ở Chương 1–2 dùng từ chọn lọc từ giáo trình và theo chủ đề. Chương 3–10 dùng bộ từ bổ trợ theo chủ đề, cùng liên kết mở phần bài tập và đáp án gốc.

## GitHub Pages

1. Đưa `docs/`, `netlify.toml`, `.gitignore` và README vào một kho mã GitHub. Chọn nhánh chính `main`.
2. Trong **Settings → Pages**, chọn **Deploy from a branch**, nhánh `main`, thư mục `/docs`, rồi lưu.
3. Mở địa chỉ hiển thị ở phần Pages để kiểm tra trang công khai.

## Netlify

1. Trong Netlify, chọn **Add new project → Import an existing project**, kết nối kho GitHub ở trên.
2. Dùng nhánh `main`. Cấu hình ở `netlify.toml` đặt thư mục xuất bản là `docs`. Trang HTML tĩnh không cần lệnh build.
3. Để sửa nội dung, cập nhật `docs/lessons.js` trong GitHub. Để đổi giao diện, cập nhật `docs/index.html` và `docs/style.css`. Netlify dùng Git làm nguồn và có thể tạo bản xem trước khi mở pull request.

Trên bản trực tuyến, dùng **Tài liệu của tôi** để chọn một PDF và chọn nhiều tệp MP3 cùng lúc. Tệp được mở cục bộ trong phiên trình duyệt. Mã nguồn và thư mục xuất bản chỉ chứa website và dữ liệu từ vựng.

## Phát âm

MP3 của sách dùng để luyện nghe đối thoại. Nút loa đọc từng từ qua tính năng giọng nói của trình duyệt và chỉ nhận các giọng có mã `zh-TW`. Trong **Luyện nghe**, chọn giọng nếu thiết bị có nhiều lựa chọn. Nếu danh sách trống, cần bổ sung giọng Hoa ngữ Đài Loan ở hệ điều hành hoặc dùng một trình duyệt/thiết bị có giọng này.

Mỗi dòng từ vựng dùng định dạng `chữ Hán|pinyin|nghĩa tiếng Việt`. Dòng chương bắt đầu bằng `# `, dòng bài bắt đầu bằng `@ ` và gồm `trang bài|trang đáp án|tên Hoa ngữ|tên tiếng Việt`. Thứ tự xác định mã bài và tệp MP3.
