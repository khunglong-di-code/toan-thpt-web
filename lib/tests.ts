import "server-only";
import { query } from "./db";
import { finalizeExpiredForUser } from "./exam-server";

export type TestStatus = "chua-lam" | "da-lam" | "chua-mo" | "qua-han";

export type StudentTest = {
  id: number;
  title: string;
  assignedAt: string;
  openAt: string;
  dueAt: string;
  durationMin: number;
  sessionMode: boolean;
  revealKey: boolean; // học sinh được xem đáp án đúng chưa
  status: TestStatus;
  inProgress: boolean; // đã bấm "Bắt đầu làm bài" nhưng chưa nộp
  score: number | null;
  submittedAt: string | null;
  durationSec: number | null;
};

type Row = {
  id: number;
  title: string;
  assigned_at: Date | string;
  open_at: Date | string;
  due_at: Date | string;
  duration_min: number;
  session_mode: boolean;
  reveal_key: string;
  score: string | number | null;
  started_at: Date | string | null;
  submitted_at: Date | string | null;
};

const toIso = (v: Date | string | null) => (v == null ? null : new Date(v).toISOString());

export function statusOf(
  r: { open_at: Date | string; due_at: Date | string; submitted_at: Date | string | null; started_at?: Date | string | null },
  now = Date.now(),
): TestStatus {
  if (r.submitted_at) return "da-lam";
  if (r.started_at) return "chua-lam"; // đang làm dở: vẫn cho làm tiếp đến hết giờ
  if (now < new Date(r.open_at).getTime()) return "chua-mo";
  if (now > new Date(r.due_at).getTime()) return "qua-han";
  return "chua-lam";
}

const SELECT = `
  SELECT t.id, t.title, t.assigned_at, t.open_at,
         COALESCE(o.due_at, t.due_at) AS due_at,
         t.duration_min, t.session_mode, t.reveal_key,
         s.score, s.started_at, s.submitted_at
  FROM tests t
  LEFT JOIN test_overrides o ON o.test_id = t.id AND o.user_id = $1
  LEFT JOIN submissions s ON s.test_id = t.id AND s.user_id = $1`;

function toStudentTest(r: Row): StudentTest {
  const submittedAt = toIso(r.submitted_at);
  const startedAt = toIso(r.started_at);
  return {
    id: r.id,
    title: r.title,
    assignedAt: toIso(r.assigned_at)!,
    openAt: toIso(r.open_at)!,
    dueAt: toIso(r.due_at)!,
    durationMin: r.duration_min,
    sessionMode: r.session_mode,
    revealKey: r.reveal_key === "now" || Date.now() > new Date(r.due_at).getTime(),
    status: statusOf(r),
    inProgress: !!startedAt && !submittedAt,
    score: r.score == null ? null : Number(r.score),
    submittedAt,
    durationSec:
      submittedAt && startedAt ? Math.round((Date.parse(submittedAt) - Date.parse(startedAt)) / 1000) : null,
  };
}

export async function listTestsForStudent(userId: number): Promise<StudentTest[]> {
  await finalizeExpiredForUser(userId);
  const rows = await query<Row>(`${SELECT} ORDER BY t.assigned_at DESC`, [userId]);
  return rows.map(toStudentTest);
}

export async function getTestForStudent(userId: number, testId: number): Promise<StudentTest | null> {
  if (!Number.isInteger(testId)) return null;
  await finalizeExpiredForUser(userId);
  const rows = await query<Row>(`${SELECT} WHERE t.id = $2`, [userId, testId]);
  return rows[0] ? toStudentTest(rows[0]) : null;
}
