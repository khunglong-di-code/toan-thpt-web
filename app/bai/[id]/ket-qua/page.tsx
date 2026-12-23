import Link from "next/link";
import Topbar from "@/components/Topbar";
import { fmtDateTime, fmtDuration, fmtScore } from "@/lib/format";
import { loadTest } from "../load";
import { getAttempt } from "@/lib/exam-server";
import { grade } from "@/lib/exam";
import { buildReview } from "@/lib/review";
import { renderContent } from "@/lib/content";
import Review from "@/components/Review";
import "katex/dist/katex.min.css";

export const dynamic = "force-dynamic";

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, test } = await loadTest(params, "done");
  const attempt = await getAttempt(user.id, test.id);
  const parts = attempt?.answerKey?.p1 ? grade(attempt.answers, attempt.answerKey) : null;
  const items = attempt?.answerKey?.p1 ? buildReview(attempt.answers, attempt.answerKey) : null;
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
            {parts && (
              <>
                <li><span>Phần I (tối đa 3 điểm)</span><b>{fmtScore(parts.p1)}</b></li>
                <li><span>Phần II (tối đa 4 điểm)</span><b>{fmtScore(parts.p2)}</b></li>
                <li><span>Phần III (tối đa 3 điểm)</span><b>{fmtScore(parts.p3)}</b></li>
              </>
            )}
            <li><span>Nộp lúc</span><b>{test.submittedAt ? fmtDateTime(test.submittedAt) : ""}</b></li>
          </ul>
          <div className="actions">
            <Link href="/trang-chu" className="btn btn-primary">Về trang chủ</Link>
          </div>
        </div>
        {items && attempt && (
          <>
            <h1 style={{ maxWidth: 900, margin: "32px auto 0", fontSize: 22 }}>Xem lại bài làm</h1>
            {!test.revealKey && (
              <p style={{ maxWidth: 900, margin: "6px auto 0", color: "var(--muted)" }}>
                Bạn xem được từng câu đúng hay sai. Đáp án đúng sẽ hiện sau hạn nộp bài của lớp.
              </p>
            )}
            <Review items={items} content={renderContent(attempt.content)} revealKey={test.revealKey} />
          </>
        )}
      </main>
    </>
  );
}
