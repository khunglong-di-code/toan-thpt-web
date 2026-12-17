import Link from "next/link";
import Topbar from "@/components/Topbar";
import { fmtDateTime } from "@/lib/format";
import { loadTest } from "../load";
import { startExam } from "../lam-bai/actions";

export const dynamic = "force-dynamic";

export default async function PreparePage({ params }: { params: Promise<{ id: string }> }) {
  const { user, test } = await loadTest(params, "open");
  return (
    <>
      <Topbar user={user} />
      <main className="container">
        <div className="panel">
          <h1>Chuẩn bị làm bài</h1>
          <ul className="info-list">
            <li><span>Bài kiểm tra</span><b>{test.title}</b></li>
            <li><span>Thời gian làm bài</span><b>{test.durationMin} phút</b></li>
            <li><span>Hình thức</span><b>{test.sessionMode ? "Có session" : "Không session"}</b></li>
            <li><span>Hạn nộp</span><b>{fmtDateTime(test.dueAt)}</b></li>
            <li><span>Số lần làm</span><b>1 lần</b></li>
          </ul>
          <p style={{ color: "var(--muted)" }}>Khi bấm “Bắt đầu làm bài”, đồng hồ sẽ bắt đầu chạy và không thể tạm dừng.</p>
          <div className="actions">
            <Link href={`/bai/${test.id}/huong-dan`} className="btn btn-ghost">Quay lại</Link>
            <form action={startExam.bind(null, test.id)}>
              <button className="btn btn-primary">Bắt đầu làm bài</button>
            </form>
          </div>
        </div>
      </main>
    </>
  );
}
