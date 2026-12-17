import "server-only";
import { query } from "./db";
import {
  currentSession,
  emptyAnswers,
  grade,
  mergeAnswers,
  sessionWindows,
  unlockedParts,
  type AnswerKey,
  type Answers,
} from "./exam";

// Cho phép trễ vài giây do mạng khi tự nộp lúc hết giờ
export const GRACE_MS = 15_000;

export type Violation = { at: number; ms: number; kind: "roi-trang" | "mat-ket-noi" };
// Mất tín hiệu quá lâu rồi mới quay lại (đóng tab, tải lại trang) thì tính là một lần rời trang
export const GAP_MS = 45_000;

export type Attempt = {
  violations: Violation[];
  lastSeen: number | null;
  submissionId: number;
  testId: number;
  title: string;
  durationMin: number;
  sessionMode: boolean;
  content: unknown;
  answerKey: AnswerKey;
  answers: Answers;
  startedAt: number;
  submittedAt: number | null;
  skips: number[];
};

type Row = {
  id: number;
  test_id: number;
  title: string;
  duration_min: number;
  session_mode: boolean;
  content: unknown;
  answer_key: AnswerKey;
  answers: Answers | null;
  started_at: Date | string;
  submitted_at: Date | string | null;
  session_skips: (number | null)[] | null;
  violations: Violation[] | null;
  last_seen: Date | string | null;
};

export async function getAttempt(userId: number, testId: number): Promise<Attempt | null> {
  const rows = await query<Row>(
    `SELECT s.id, s.test_id, t.title, t.duration_min, t.session_mode, t.content, t.answer_key,
            s.answers, s.started_at, s.submitted_at, s.session_skips, s.violations, s.last_seen
     FROM submissions s JOIN tests t ON t.id = s.test_id
     WHERE s.user_id = $1 AND s.test_id = $2`,
    [userId, testId],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    submissionId: r.id,
    testId: r.test_id,
    title: r.title,
    durationMin: r.duration_min,
    sessionMode: r.session_mode,
    content: r.content,
    answerKey: r.answer_key,
    answers: { ...emptyAnswers(), ...(r.answers ?? {}) },
    startedAt: new Date(r.started_at).getTime(),
    submittedAt: r.submitted_at ? new Date(r.submitted_at).getTime() : null,
    violations: r.violations ?? [],
    lastSeen: r.last_seen ? new Date(r.last_seen).getTime() : null,
    skips: (r.session_skips ?? []).map((x) => (x == null ? NaN : Number(x))),
  };
}

export const deadlineOf = (a: Attempt) => a.startedAt + a.durationMin * 60_000;

export function windowsOf(a: Attempt) {
  return sessionWindows(a.startedAt, a.durationMin, a.skips.map((x) => (Number.isNaN(x) ? undefined : x)) as number[]);
}

export function allowedPartsNow(a: Attempt, now = Date.now()) {
  return unlockedParts(a.sessionMode, a.sessionMode ? currentSession(windowsOf(a), now) : null);
}

/** Lưu bài làm (chỉ các phần đang mở). Trả về bài làm sau khi ghép. */
export async function saveAttempt(a: Attempt, incoming: Answers, now = Date.now()) {
  if (a.submittedAt || now > deadlineOf(a) + GRACE_MS) return a.answers;
  // Nhận cả các phần vừa bị khóa trong 5 giây trước, phòng khi lần lưu cuối đến trễ do mạng
  const at = Math.min(now, deadlineOf(a) - 1);
  const allowed = [...new Set([...allowedPartsNow(a, at), ...allowedPartsNow(a, at - 5000)])];
  const merged = mergeAnswers(a.answers, incoming, allowed);
  await query(`UPDATE submissions SET answers = $1 WHERE id = $2 AND submitted_at IS NULL`, [
    JSON.stringify(merged),
    a.submissionId,
  ]);
  a.answers = merged;
  return merged;
}

/** Chấm và đóng bài. Thời điểm nộp không vượt quá hạn 90 phút. */
export async function finalizeAttempt(a: Attempt, now = Date.now()) {
  if (a.submittedAt) return;
  const score = grade(a.answers, a.answerKey).total;
  const submittedAt = new Date(Math.min(now, deadlineOf(a))).toISOString();
  await query(`UPDATE submissions SET score = $1, submitted_at = $2 WHERE id = $3 AND submitted_at IS NULL`, [
    score,
    submittedAt,
    a.submissionId,
  ]);
  a.submittedAt = Date.parse(submittedAt);
}

/** Tự nộp các bài đã hết giờ mà trình duyệt chưa kịp nộp (ví dụ học sinh đóng máy). */
export async function finalizeExpiredForUser(userId: number) {
  const rows = await query<{ test_id: number }>(
    `SELECT s.test_id FROM submissions s JOIN tests t ON t.id = s.test_id
     WHERE s.user_id = $1 AND s.submitted_at IS NULL
       AND s.started_at + (t.duration_min * interval '1 minute') + interval '15 seconds' < now()`,
    [userId],
  );
  for (const r of rows) {
    const a = await getAttempt(userId, r.test_id);
    if (a) await finalizeAttempt(a);
  }
}

/** Ghi một lần rời trang. Bỏ qua nếu bài đã nộp hoặc rời quá ngắn (dưới 2 giây). */
export async function addViolation(a: Attempt, ms: number, kind: Violation["kind"], now = Date.now()) {
  if (a.submittedAt || ms < 2000 || now > deadlineOf(a) + GRACE_MS) return a.violations.length;
  const v: Violation = { at: now - ms, ms: Math.min(Math.round(ms), 90 * 60_000), kind };
  await query(`UPDATE submissions SET violations = violations || $1::jsonb WHERE id = $2 AND submitted_at IS NULL`, [
    JSON.stringify([v]),
    a.submissionId,
  ]);
  a.violations = [...a.violations, v];
  return a.violations.length;
}

export async function touchAttempt(a: Attempt) {
  await query(`UPDATE submissions SET last_seen = now() WHERE id = $1 AND submitted_at IS NULL`, [a.submissionId]);
}
