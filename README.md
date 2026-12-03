# Sổ tay Hoa ngữ B2

Mở `docs/index.html` trong Chrome hoặc Edge để học trên máy. `docs/media` chứa 31 tệp MP3 và bảy phần PDF. Mỗi bài tự mở đúng tệp nghe, trang bài tập và trang đáp án. Nút **Tài liệu của tôi** cho phép dùng PDF hoặc MP3 cá nhân thay cho bản mặc định.

Website có 10 chương, 30 bài nhỏ và 591 mục từ vựng theo bài. Mốc trang bài tập và đáp án theo mục lục bản scan. Các bài ở Chương 1–2 dùng từ chọn lọc từ giáo trình và theo chủ đề. Chương 3–10 dùng bộ từ bổ trợ theo chủ đề, cùng liên kết mở phần bài tập và đáp án gốc.

**Đọc hiểu** mở các trang scan gốc của từng bài, gồm các phần điền từ, đọc tài liệu và đọc đoạn ngắn. Phần nhận dạng chữ phồn thể có thể sao chép để tra. Trình duyệt có hỗ trợ dịch trên thiết bị có thể hiện bản dịch tiếng Việt bên cạnh trang scan. Nút **Mở Google Dịch** dùng được khi dịch tại chỗ không khả dụng. Thanh tra Trung–Việt có ở đầu mỗi bài.

**Trắc nghiệm** dùng phiếu A–D và đáp án theo số câu 1–30 của từng bài trong sách. **Ôn từ** là trắc nghiệm từ vựng. **Luyện gõ** có tùy chọn tự chuyển khi gõ đúng, được lưu trên thiết bị.

Mỗi bài cũng có một đoạn đọc và bài điền từ bổ trợ. Từ trong đoạn đó được đưa vào bảng **Từ vựng** với bộ lọc riêng. Bài 1-3 có sáu câu hoàn thành câu dựa theo dạng bài trong ảnh. Nội dung bổ trợ nằm trong `docs/practice.js`, chỉ mục trang sách, đáp án và văn bản nhận dạng nằm trong `docs/textbook-data.js`.

## GitHub Pages

1. Đưa `docs/`, `netlify.toml`, `.gitignore` và README vào một kho mã GitHub. Chọn nhánh chính `main`.
2. Trong **Settings → Pages**, chọn **Deploy from a branch**, nhánh `main`, thư mục `/docs`, rồi lưu.
3. Mở địa chỉ hiển thị ở phần Pages để kiểm tra trang công khai.

## Netlify

1. Trong Netlify, chọn **Add new project → Import an existing project**, kết nối kho GitHub ở trên.
2. Dùng nhánh `main`. Cấu hình ở `netlify.toml` đặt thư mục xuất bản là `docs`. Trang HTML tĩnh không cần lệnh build.
3. Để sửa nội dung, cập nhật `docs/lessons.js` trong GitHub. Để đổi giao diện, cập nhật `docs/index.html` và `docs/style.css`. Netlify dùng Git làm nguồn và có thể tạo bản xem trước khi mở pull request.

Các tệp trong `docs/media` được phục vụ trực tiếp trên website. Nếu chọn PDF hoặc MP3 qua **Tài liệu của tôi**, tệp cá nhân chỉ được mở cục bộ trong phiên trình duyệt.

## Phát âm

MP3 của sách dùng để luyện nghe đối thoại. Nút loa đọc từng từ qua tính năng giọng nói của trình duyệt và chỉ nhận các giọng có mã `zh-TW`. Trong **Luyện nghe**, chọn giọng nếu thiết bị có nhiều lựa chọn. Nếu danh sách trống, cần bổ sung giọng Hoa ngữ Đài Loan ở hệ điều hành hoặc dùng một trình duyệt/thiết bị có giọng này.

Mỗi dòng từ vựng dùng định dạng `chữ Hán|pinyin|nghĩa tiếng Việt`. Dòng chương bắt đầu bằng `# `, dòng bài bắt đầu bằng `@ ` và gồm `trang bài|trang đáp án|tên Hoa ngữ|tên tiếng Việt`. Thứ tự xác định mã bài và tệp MP3.
