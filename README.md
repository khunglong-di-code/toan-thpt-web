# Luyện đề Toán THPT

Website cho học sinh làm bài kiểm tra và thi thử Toán THPT theo cấu trúc đề mới (Phần I trắc nghiệm, Phần II đúng sai, Phần III trả lời ngắn). Giáo viên giao đề và xem bài làm.

## Chạy thử tại máy (1 lệnh)

Cần Node.js 20 trở lên.

```bash
npm install && npm run dev
```

Mở http://localhost:3000. Khi chạy tại máy, dữ liệu lưu trong thư mục `.data` (Postgres nhúng, không cần cài gì thêm). Lần đầu chạy sẽ tự tạo:

| Tài khoản | Email | Mật khẩu |
|---|---|---|
| Giáo viên | `giaovien@example.com` | `doimatkhaunay` |
| Học sinh mẫu | `hocsinh@example.com` | `hocsinh123` |

cùng vài bài kiểm tra mẫu (chỉ khi chạy tại máy, trên Vercel không bao giờ tạo bài mẫu). Xóa thư mục `.data` để làm lại từ đầu.

## Đưa lên Vercel

1. Import repo này trên Vercel.
2. Trong Vercel, vào Storage, tạo database Neon (Postgres) và nối vào project: biến `DATABASE_URL` sẽ tự có.
3. Thêm biến môi trường `AUTH_SECRET` (chuỗi ngẫu nhiên dài), `TEACHER_EMAIL`, `TEACHER_PASSWORD`, `TEACHER_NAME`. Xem `.env.example`.
4. Deploy. Bảng dữ liệu và tài khoản giáo viên được tạo tự động ở lần truy cập đầu tiên.

## Công nghệ

Next.js (App Router), Postgres (Neon trên Vercel, PGlite tại máy), mật khẩu băm bằng bcrypt, phiên đăng nhập bằng cookie ký JWT. Không dùng thư viện giao diện, chỉ CSS thuần.

## Tiến độ

- [x] Bước 1: Đăng ký, đăng nhập, trang chủ danh sách bài (lọc, sắp xếp, trạng thái, màu), hướng dẫn, chuẩn bị làm bài, kết quả
- [x] Bước 2: Màn hình làm bài (đề và phiếu trả lời, đồng hồ 90 phút, session, chấm điểm, tự nộp khi hết giờ)
- [x] Bước 3: Trang giáo viên (giao bài LaTeX hoặc PDF, nhập đáp án, mở lại bài quá hạn, xem kết quả). Cách soạn đề: docs/DE-LATEX.md
- [ ] Bước 4: Hướng dẫn chi tiết, quy định soạn đề LaTeX, deploy
