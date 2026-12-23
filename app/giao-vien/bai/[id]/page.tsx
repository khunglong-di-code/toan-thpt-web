import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import Topbar from "@/components/Topbar";
import { fmtDateTime, fmtDuration, fmtScore } from "@/lib/format";
import { grade } from "@/lib/exam";
import { statusOf } from "@/lib/tests";
import { finalizeExpiredForUser } from "@/lib/exam-server";
import { defaultDue, isoToLocal } from "@/lib/time";
import { keyToText } from "@/lib/parse-key";
import TestForm from "../../TestForm";
import DeleteButton from "../../DeleteButton";
import { deleteTestAction, reopenAction, updateTestAction } from "../../actions";

export const dynamic = "force-dynamic";

type TestRow = { id: number; title: string; reveal_key: string; open_at: string; due_at: string; session_mode: boolean; answer_key: Parameters<typeof grade>[1] };
type StuRow = {
  id: number; full_name: string; email: string;
  answers: Parameters<typeof grade>[0] | null; started_at: string | null; submitted_at: string | null;
  score: string | null; eff_due: string; violations: { at: number; ms: number }[] | null;
};

const LABEL = { "chua-lam": "Chưa làm", "da-lam": "Đã nộp", "chua-mo": "Chưa mở", "qua-han": "Quá hạn" } as const;

export default async function TeacherTest({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ moi?: string }> }) {
  const user = await requireUser("teacher");
  const id = Number((await params).id);
  const sp = await searchParams;
  if (!Number.isInteger(id)) notFound();
  const tests = await query<TestRow>(`SELECT id, title, open_at, due_at, session_mode, reveal_key, answer_key FROM tests WHERE id = $1`, [id]);
  const t = tests[0];
  if (!t) notFound();

  // Tự nộp các bài đã hết giờ để bảng kết quả luôn đủ điểm
  const pending = await query<{ user_id: number }>(
    `SELECT user_id FROM submissions WHERE test_id = $1 AND submitted_at IS NULL`, [id]);
  for (const p of pending) await finalizeExpiredForUser(p.user_id);

  const students = await query<StuRow>(
    `SELECT u.id, u.full_name, u.email, s.answers, s.started_at, s.submitted_at, s.score, s.violations,
            COALESCE(o.due_at, $2::timestamptz) AS eff_due
     FROM users u
     LEFT JOIN submissions s ON s.user_id = u.id AND s.test_id = $1
     LEFT JOIN test_overrides o ON o.user_id = u.id AND o.test_id = $1
     WHERE u.role = 'student' ORDER BY u.full_name`,
    [id, t.due_at],
  );
  const iso = (v: string | Date) => new Date(v).toISOString();

  return (
    <>
      <Topbar user={user} />
      <main className="container">
        <Link href="/giao-vien" className="backlink">← Các bài đã giao</Link>
        <div className="page-head"><h1>{t.title}</h1></div>
        {sp.moi && <div className="alert alert-success">Đã tạo bài và giao cho tất cả học sinh.</div>}

        <h2 style={{ fontSize: 18 }}>Kết quả học sinh</h2>
        {students.length === 0 ? (
          <p className="empty">Chưa có học sinh nào đăng ký.</p>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr><th>Học sinh</th><th>Trạng thái</th><th>Điểm</th><th>Phần I</th><th>Phần II</th><th>Phần III</th><th>Thời gian</th><th>Cảnh cáo</th><th>Mở lại bài / Xem bài làm</th></tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const status = statusOf({ open_at: t.open_at, due_at: s.eff_due, submitted_at: s.submitted_at, started_at: s.started_at });
                  const g = s.submitted_at && s.answers && t.answer_key?.p1 ? grade(s.answers, t.answer_key) : null;
                  const dur = s.submitted_at && s.started_at ? Math.round((Date.parse(iso(s.submitted_at)) - Date.parse(iso(s.started_at))) / 1000) : null;
                  const label = s.started_at && !s.submitted_at ? "Đang làm" : LABEL[status];
                  return (
                    <tr key={s.id}>
                      <td><b>{s.full_name}</b><div style={{ color: "var(--muted)", fontSize: 13 }}>{s.email}</div></td>
                      <td>{label}</td>
                      <td>{s.score != null ? <b>{fmtScore(Number(s.score))}</b> : "–"}</td>
                      <td>{g ? fmtScore(g.p1) : "–"}</td>
                      <td>{g ? fmtScore(g.p2) : "–"}</td>
                      <td>{g ? fmtScore(g.p3) : "–"}</td>
                      <td>{dur != null ? fmtDuration(dur) : "–"}</td>
                      <td>
                        {(s.violations ?? []).length === 0 ? (
                          s.started_at ? <span style={{ color: "var(--green)" }}>Không</span> : "–"
                        ) : (
                          <details>
                            <summary style={{ cursor: "pointer", color: "var(--danger)", fontWeight: 700 }}>
                              {s.violations!.length} lần ({Math.round(s.violations!.reduce((n, v) => n + v.ms, 0) / 1000)} giây)
                            </summary>
                            <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13 }}>
                              {s.violations!.map((v, i) => (
                                <li key={i}>{fmtDateTime(new Date(v.at).toISOString())}, rời trang {Math.round(v.ms / 1000)} giây</li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </td>
                      <td>
                        {status === "qua-han" ? (
                          <form action={reopenAction.bind(null, id, s.id)} className="reopen">
                            <input type="datetime-local" name="due" defaultValue={defaultDue(3)} required />
                            <button className="btn btn-ghost btn-sm">Mở lại</button>
                          </form>
                        ) : status === "da-lam" ? <Link href={`/giao-vien/bai/${id}/hoc-sinh/${s.id}`}>Xem bài làm</Link> : <span style={{ color: "var(--muted)", fontSize: 13 }}>Hạn {fmtDateTime(iso(s.eff_due))}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <h2 style={{ fontSize: 18, marginTop: 32 }}>Thông tin bài</h2>
        <TestForm
          action={updateTestAction.bind(null, id)}
          mode="edit"
          initial={{ title: t.title, openAt: isoToLocal(t.open_at), dueAt: isoToLocal(t.due_at), sessionMode: t.session_mode, reveal: t.reveal_key === "now" ? "now" : "after_due", key: t.answer_key?.p1 ? keyToText(t.answer_key) : undefined }}
        />
        <p style={{ color: "var(--muted)", fontSize: 14 }}>Muốn đổi nội dung đề (chữ, ảnh) thì tạo bài mới. Đổi đáp án ở trên thì điểm các bài đã nộp được chấm lại.</p>
        <div className="danger-zone"><DeleteButton action={deleteTestAction.bind(null, id)} title={t.title} /></div>
      </main>
    </>
  );
}
