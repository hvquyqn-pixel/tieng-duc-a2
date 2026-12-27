# Tiếng Đức B1

App luyện tiếng Đức A1 đến B1, giao diện tiếng Việt, theo dạng Goethe-Zertifikat B1. Không cần đăng nhập.

- `index.html`, `app.css`, `app.js`: giao diện và cách hoạt động. `sw.js`: dùng được khi mất mạng.
- `cards.json`: 2.766 thẻ từ vựng. `data/exams.json`: hai bộ đề. `data/extra.json`: ngữ pháp, mẫu câu. `data/lessons.json`: bài nền A2. `data/more.json`: bài nghe theo bậc, bài đọc thêm. Nội dung soạn ở `tools/src`, dựng và kiểm tra bằng `tools/build.py`, âm thanh bằng `tools/tts.py`.
- `audio/`: từ vựng; `audio/h`: bài nghe; `audio/s`: bài nói; `audio/r`: mẫu câu; `audio/l`: bài nền; `audio/m`: bài nghe theo bậc (giọng Supertonic 3).
- Kết quả học lưu trong trình duyệt của từng máy. Gộp giữa các máy ở mục Tiến bộ.
- Các đề được viết riêng cho app, không phải đề chính thức của Goethe-Institut. Phông chữ Barlow: giấy phép OFL.
