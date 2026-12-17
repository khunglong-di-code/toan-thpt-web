"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { getTestForStudent } from "@/lib/tests";
import { currentSession, SESSIONS, type Answers } from "@/lib/exam";
import { addViolation, finalizeAttempt, getAttempt, saveAttempt, touchAttempt, windowsOf } from "@/lib/exam-server";

export async function startExam(testId: number) {
  const user = await requireUser("student");
  const test = await getTestForStudent(user.id, testId);
  if (!test || test.status !== "chua-lam") redirect("/trang-chu");
  // Mỗi bài chỉ làm 1 lần: nếu đã bắt đầu rồi thì giữ nguyên giờ bắt đầu cũ
  await query(
    `INSERT INTO submissions (test_id, user_id, started_at) VALUES ($1, $2, now()) ON CONFLICT (test_id, user_id) DO NOTHING`,
    [testId, user.id],
  );
  redirect(`/bai/${testId}/lam-bai`);
}

export type SyncResult = { ok: boolean; submitted: boolean; skips: (number | null)[]; serverNow: number };

export async function saveAnswers(testId: number, answers: Answers): Promise<SyncResult> {
  const user = await requireUser("student");
  const a = await getAttempt(user.id, testId);
  if (!a) return { ok: false, submitted: false, skips: [], serverNow: Date.now() };
  await saveAttempt(a, answers);
  return { ok: true, submitted: !!a.submittedAt, skips: toJson(a.skips), serverNow: Date.now() };
}

export async function skipSession(testId: number, index: number, answers: Answers): Promise<SyncResult> {
  const user = await requireUser("student");
  const a = await getAttempt(user.id, testId);
  if (!a || a.submittedAt) return { ok: false, submitted: !!a?.submittedAt, skips: a ? toJson(a.skips) : [], serverNow: Date.now() };
  await saveAttempt(a, answers);
  const now = Date.now();
  const cur = currentSession(windowsOf(a), now);
  // Chỉ bỏ qua đúng session đang chạy, không bỏ qua session cuối
  if (cur.index === index && index < SESSIONS.length - 1) {
    const skips = toJson(a.skips);
    while (skips.length <= index) skips.push(null);
    skips[index] = now;
    await query(`UPDATE submissions SET session_skips = $1 WHERE id = $2`, [JSON.stringify(skips), a.submissionId]);
    a.skips = skips.map((x) => (x == null ? NaN : x));
  }
  return { ok: true, submitted: false, skips: toJson(a.skips), serverNow: now };
}

export async function submitExam(testId: number, answers: Answers) {
  const user = await requireUser("student");
  const a = await getAttempt(user.id, testId);
  if (!a) return { ok: false };
  await saveAttempt(a, answers);
  await finalizeAttempt(a);
  return { ok: true };
}

function toJson(skips: number[]): (number | null)[] {
  return skips.map((x) => (Number.isNaN(x) ? null : x));
}

/** Học sinh quay lại trang sau khi rời đi `awayMs` mili giây. */
export async function reportAway(testId: number, awayMs: number): Promise<{ count: number; submitted: boolean }> {
  const user = await requireUser("student");
  const a = await getAttempt(user.id, testId);
  if (!a) return { count: 0, submitted: false };
  const ms = Number.isFinite(awayMs) ? Math.max(0, awayMs) : 0;
  const count = await addViolation(a, ms, "roi-trang");
  await touchAttempt(a);
  return { count, submitted: !!a.submittedAt };
}

/** Tín hiệu "còn đang làm bài", gửi định kỳ. */
export async function ping(testId: number): Promise<{ submitted: boolean; serverNow: number }> {
  const user = await requireUser("student");
  const a = await getAttempt(user.id, testId);
  if (!a) return { submitted: false, serverNow: Date.now() };
  await touchAttempt(a);
  return { submitted: !!a.submittedAt, serverNow: Date.now() };
}
