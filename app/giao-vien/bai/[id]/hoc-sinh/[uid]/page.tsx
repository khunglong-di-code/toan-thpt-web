import Link from "next/link";
import { notFound } from "next/navigation";
import "katex/dist/katex.min.css";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import Topbar from "@/components/Topbar";
import Review from "@/components/Review";
import { renderContent } from "@/lib/content";
import { buildReview } from "@/lib/review";
import { fmtDateTime, fmtDuration, fmtScore } from "@/lib/format";
import type { AnswerKey, Answers } from "@/lib/exam";
import { finalizeExpiredForUser } from "@/lib/exam-server";

export const dynamic = "force-dynamic";

type Row = {
  title: string; content: unknown; answer_key: AnswerKey; full_name: string; email: string;
  answers: Answers | null; score: string | null; started_at: string; submitted_at: string | null;
  violations: { at: number; ms: number }[] | null;
};

export default async function StudentReview({ params }: { params: Promise<{ id: string; uid: string }> }) {
  const user = await requireUser("teacher");
  const { id, uid } = await params;
  const testId = Number(id);
  const userId = Number(uid);
  if (!Number.isInteger(testId) || !Number.isInteger(userId)) notFound();
  await finalizeExpiredForUser(userId);
  const rows = await query<Row>(
    `SELECT t.title, t.content, t.answer_key, u.full_name, u.email, s.answers, s.score, s.started_at, s.submitted_at, s.violations
     FROM submissions s JOIN tests t ON t.id = s.test_id JOIN users u ON u.id = s.user_id
     WHERE s.test_id = $1 AND s.user_id = $2`,
    [testId, userId],
  );
  const r = rows[0];
  if (!r) notFound();
  const items = r.answer_key?.p1 ? buildReview(r.answers, r.answer_key) : null;
  const dur = r.submitted_at ? Math.round((Date.parse(new Date(r.submitted_at).toISOString()) - Date.parse(new Date(r.started_at).toISOString())) / 1000) : null;
  const warns = r.violations ?? [];

  return (
    <>
      <Topbar user={user} />
      <main className="container">
        <Link href={`/giao-vien/bai/${testId}`} className="backlink">← {r.title}</Link>
        <div className="page-head">
          <div>
            <h1>{r.full_name}</h1>
            <p>{r.email}</p>
          </div>
        </div>
        <div className="panel" style={{ maxWidth: 900 }}>
          <div className="big-score" style={{ fontSize: 44 }}>{r.score != null ? fmtScore(Number(r.score)) : "Chưa chấm"} <small style={{ fontSize: 16, color: "var(--muted)" }}>/ 10</small></div>
          <ul className="info-list">
            <li><span>Bài</span><b>{r.title}</b></li>
            <li><span>Thời gian làm bài</span><b>{dur != null ? fmtDuration(dur) : "Đang làm"}</b></li>
            {r.submitted_at && <li><span>Nộp lúc</span><b>{fmtDateTime(new Date(r.submitted_at).toISOString())}</b></li>}
            <li>
              <span>Cảnh cáo (rời trang)</span>
              <b style={{ color: warns.length ? "var(--danger)" : "var(--green)" }}>
                {warns.length ? `${warns.length} lần, tổng ${Math.round(warns.reduce((n, v) => n + v.ms, 0) / 1000)} giây` : "Không"}
              </b>
            </li>
          </ul>
        </div>
        {items ? (
          <Review items={items} content={renderContent(r.content)} revealKey />
        ) : (
          <p className="empty">Bài này chưa có đáp án nên chưa xem lại được.</p>
        )}
      </main>
    </>
  );
}
