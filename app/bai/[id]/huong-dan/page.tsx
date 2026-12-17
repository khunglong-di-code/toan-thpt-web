import Link from "next/link";
import Topbar from "@/components/Topbar";
import { loadTest } from "../load";

export const dynamic = "force-dynamic";

export default async function GuidePage({ params }: { params: Promise<{ id: string }> }) {
  const { user, test } = await loadTest(params, "open");
  return (
    <>
      <Topbar user={user} />
      <main className="container">
        <div className="panel">
          <h1>Hướng dẫn làm bài</h1>
          <p style={{ color: "var(--muted)", margin: 0 }}>{test.title}</p>
          <div className="guide-scroll">
            <h2>Cấu trúc đề</h2>
            <p>Đề gồm 3 phần: Phần I trắc nghiệm nhiều lựa chọn (12 câu), Phần II trắc nghiệm đúng sai (4 câu, mỗi câu 4 ý), Phần III trắc nghiệm trả lời ngắn (6 câu).</p>
            <h2>Màn hình làm bài</h2>
            <p>Bên trái là đề, bên phải là phiếu trả lời. Bạn có thể kéo thanh ở giữa để chỉnh độ rộng hai bên.</p>
            <h2>Cách trả lời</h2>
            <p>Phần I: chạm vào A, B, C hoặc D. Phần II: chọn Đúng hoặc Sai cho từng ý a, b, c, d. Phần III: gõ số, tối đa 4 chữ số (không tính dấu âm và dấu phẩy).</p>
            <h2>Thời gian</h2>
            <p>Thời gian làm bài là {test.durationMin} phút. Hết giờ, bài làm được tự động nộp.</p>
            {test.sessionMode && (
              <>
                <h2>Làm bài theo session</h2>
                <p>Bài này chia thành nhiều session có giới hạn thời gian. Hết thời gian một session, hệ thống tự chuyển sang session tiếp theo và khóa phần trước. Bạn có thể bấm “Bỏ qua session hiện tại”, thời gian dư sẽ được cộng vào session xem lại cuối cùng.</p>
              </>
            )}
            <p style={{ color: "var(--muted)", fontStyle: "italic" }}>(Bản hướng dẫn chi tiết có hình minh họa sẽ được bổ sung sau khi chạy thử.)</p>
          </div>
          <div className="actions">
            <Link href="/trang-chu" className="btn btn-ghost">Quay lại</Link>
            <Link href={`/bai/${test.id}/chuan-bi`} className="btn btn-primary">Bỏ qua</Link>
          </div>
        </div>
      </main>
    </>
  );
}
