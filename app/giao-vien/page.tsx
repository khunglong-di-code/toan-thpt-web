import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import Topbar from "@/components/Topbar";
import { fmtDate, fmtDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

type Row = { id: number; title: string; assigned_at: string; due_at: string; session_mode: boolean; submitted: number; students: number };

export default async function TeacherHome() {
  const user = await requireUser("teacher");
  const tests = await query<Row>(
    `SELECT t.id, t.title, t.assigned_at, t.due_at, t.session_mode,
            (SELECT count(*)::int FROM submissions s WHERE s.test_id = t.id AND s.submitted_at IS NOT NULL) AS submitted,
            (SELECT count(*)::int FROM users WHERE role = 'student') AS students
     FROM tests t ORDER BY t.assigned_at DESC`,
  );
  return (
    <>
      <Topbar user={user} />
      <main className="container">
        <div className="page-head">
          <div>
            <h1>Các bài đã giao</h1>
            <p>{tests.length} bài kiểm tra</p>
          </div>
          <Link href="/giao-vien/moi" className="btn btn-primary">+ Giao bài mới</Link>
        </div>
        {tests.length === 0 ? (
          <p className="empty">Chưa có bài nào. Bấm “Giao bài mới” để bắt đầu.</p>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr><th>Tên bài</th><th>Ngày giao</th><th>Hạn nộp</th><th>Hình thức</th><th>Đã nộp</th><th></th></tr>
              </thead>
              <tbody>
                {tests.map((t) => (
                  <tr key={t.id}>
                    <td><b>{t.title}</b></td>
                    <td>{fmtDate(new Date(t.assigned_at).toISOString())}</td>
                    <td>{fmtDateTime(new Date(t.due_at).toISOString())}</td>
                    <td>{t.session_mode ? "Có session" : "Không session"}</td>
                    <td>{t.submitted}/{t.students}</td>
                    <td><Link href={`/giao-vien/bai/${t.id}`}>Xem</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
