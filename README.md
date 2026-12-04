# TOCFL B2 華語學習中心 3.0 – 完整教材版

Nhánh nâng cấp đang ở giai đoạn 2. Xem [bảng nghiệm thu 30 bài](ACCEPTANCE-V3.md) và [changelog](CHANGELOG.md) để biết phần đã đối chiếu và phần còn lại.

Mở **Tổng quan** để đặt mục tiêu, chọn giao diện, nhập ngày thi hoặc xuất bản sao JSON. Nhập JSON sẽ gộp bản ghi theo ID bài/từ và thời điểm đánh giá. Dữ liệu lưu trên từng trình duyệt. Trên bàn phím, dùng Tab để chuyển điều khiển và ←/→ khi lấy nét flashcard để đổi thẻ.

Kiểm thử với Playwright và Chrome bằng `node tests/v3-smoke.cjs`. Cài Playwright sẵn trong môi trường hoặc trỏ biến `B2_PLAYWRIGHT` đến thư mục mô-đun. Biến `B2_TEST_SCREENSHOT` đặt đường dẫn ảnh thử.

Mở `docs/index.html` trong Chrome hoặc Edge để học trên máy. `docs/media` chứa 31 tệp MP3 và bảy phần PDF. Mỗi bài tự mở đúng tệp nghe, trang bài tập và trang đáp án. Nút **Tài liệu của tôi** cho phép dùng PDF hoặc MP3 cá nhân thay cho bản mặc định.

Website có 10 chương, 30 bài nhỏ và 2.939 mục từ vựng theo bài. Mốc trang bài tập và đáp án theo mục lục bản scan. Mục **Độ bao phủ** hiển thị mục từ nguồn sách theo các bảng đã rà, mục bổ sung và mục nâng cao tự biên soạn.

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

MP3 của sách dùng để luyện nghe đối thoại. Nút loa dùng giọng tổng hợp của trình duyệt và ưu tiên `zh-TW`. Chọn giọng Hoa ngữ khác trong **Luyện nghe** nếu thiết bị thiếu giọng Đài Loan. Có thể điều chỉnh tốc độ nghe từ 0,6× đến 1,2×.

Mỗi dòng từ vựng dùng định dạng `chữ Hán|pinyin|nghĩa tiếng Việt`. Dòng chương bắt đầu bằng `# `, dòng bài bắt đầu bằng `@ ` và gồm `trang bài|trang đáp án|tên Hoa ngữ|tên tiếng Việt`. Thứ tự xác định mã bài và tệp MP3.
