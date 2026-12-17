# Cách soạn đề LaTeX để tải lên website

Gửi tài liệu này cho người soạn đề. File mẫu đầy đủ: `de-mau.tex` (cùng thư mục).

## Quy tắc

1. File văn bản `.tex` mã hóa UTF-8, viết tiếng Việt có dấu bình thường.
2. Đề có đúng **3 phần**, mỗi phần mở đầu bằng một dòng riêng:
   `\phan{1}`, `\phan{2}`, `\phan{3}`.
3. Mỗi câu bắt đầu bằng `\cau`. Số câu: **Phần I 12 câu, Phần II 4 câu, Phần III 6 câu**. Không tự đánh số câu, website tự đánh.
4. **Phần I** (4 phương án): sau nội dung câu là `\A`, `\B`, `\C`, `\D` đứng trước từng phương án, theo đúng thứ tự.
5. **Phần II** (4 ý đúng/sai): sau nội dung câu là `\a`, `\b`, `\c`, `\d` đứng trước từng ý, theo đúng thứ tự.
6. **Phần III**: chỉ có nội dung câu, không có phương án. Đáp án là số, tối đa 4 chữ số (không tính dấu âm và dấu phẩy).
7. Công thức toán đặt trong `$...$` (cùng dòng) hoặc `$$...$$` (riêng dòng). Số thập phân viết `0{,}5` để có dấu phẩy đúng.
8. Dòng bắt đầu bằng `%` là chú thích, website bỏ qua. Nếu file có `\begin{document}...\end{document}` thì chỉ đọc phần bên trong.

## Lệnh hỗ trợ

Các lệnh công thức phổ biến của KaTeX: `\dfrac`, `\sqrt`, `\log`, `\int`, `\overrightarrow`, `\vec`, `\lim`, `\sum`, `\begin{cases}`, `\begin{array}`... Trong văn bản: `\textbf{}`, `\textit{}`, `\\` (xuống dòng).

## Hình vẽ và bảng biến thiên

Website **không biên dịch** TikZ, `tkz-tab`, `\includegraphics`. Hình và bảng biến thiên phải xuất thành **file ảnh** (PNG, JPG hoặc WEBP) rồi chèn bằng lệnh riêng của website:

```
\cau Cho hàm số $y=\dfrac{ax+b}{cx+d}$ có bảng biến thiên như hình dưới đây:
\hinh{cau4.png}
Đường tiệm cận ngang của đồ thị hàm số đã cho có phương trình là
\A $x=-2$ \B $y=1$ \C $y=-2$ \D $x=1$
```

- `\hinh{tên-file}` đặt ở vị trí muốn hiện ảnh (trong nội dung câu, trong một phương án hoặc một ý).
- Khi tạo bài, tải các file ảnh lên ở ô "Ảnh minh họa". **Tên file phải trùng đúng** tên trong `\hinh{...}` (không phân biệt hoa thường). Thiếu ảnh thì website báo lỗi.
- Mỗi ảnh tối đa 1 MB, tổng tối đa 3 MB. Nên cắt sát hình, nền trắng, chữ rõ. Không dùng SVG.
- Cách xuất ảnh từ LaTeX: biên dịch hình riêng bằng `standalone` rồi chuyển PDF sang PNG (`pdftoppm -png -r 200 hinh.pdf hinh`), hoặc chụp màn hình vùng hình.

## Chưa hỗ trợ (bản này)

- Hình vẽ trực tiếp bằng TikZ, bảng `tkz-tab` (đổi sang ảnh như trên).
- Các gói lệnh riêng như `ex_test`, `\choice`, `\loigiai`: cần đổi sang định dạng trên.

## Đáp án

Giáo viên nhập riêng trên website khi tạo bài (không để trong file đề):
- Phần I: 12 chữ cái, ví dụ `B B C C B B A C D A C A`
- Phần II: 4 dòng, mỗi dòng 4 ký tự, `Đ` đúng `S` sai, ví dụ `ĐSĐĐ`
- Phần III: 6 số cách nhau bằng dấu cách, ví dụ `1 12 2 0,04 -3 3,6`

## Thang điểm (tự chấm)

Phần I: 0,25 điểm/câu. Phần II: đúng 1/2/3/4 ý được 0,1/0,25/0,5/1 điểm. Phần III: 0,5 điểm/câu. Tổng 10 điểm.
