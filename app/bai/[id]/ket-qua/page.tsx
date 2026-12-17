import Link from "next/link";
import Topbar from "@/components/Topbar";
import { fmtDateTime, fmtDuration, fmtScore } from "@/lib/format";
import { loadTest } from "../load";

export const dynamic = "force-dynamic";

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, test } = await loadTest(params, "done");
  return (
    <>
      <Topbar user={user} />
      <main className="container">
        <div className="panel">
          <h1>Kết quả: {test.title}</h1>
          <div className="big-score">{test.score != null ? fmtScore(test.score) : "Chưa chấm"}</div>
          <p style={{ textAlign: "center", color: "var(--muted)", marginTop: 0 }}>điểm / 10</p>
          <ul className="info-list">
            <li><span>Thời gian làm bài</span><b>{test.durationSec != null ? fmtDuration(test.durationSec) : "Không rõ"}</b></li>
            <li><span>Nộp lúc</span><b>{test.submittedAt ? fmtDateTime(test.submittedAt) : ""}</b></li>
          </ul>
          <div className="actions">
            <Link href="/trang-chu" className="btn btn-primary">Về trang chủ</Link>
          </div>
        </div>
      </main>
    </>
  );
}
