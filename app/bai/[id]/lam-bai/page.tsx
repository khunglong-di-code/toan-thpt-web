import { notFound, redirect } from "next/navigation";
import "katex/dist/katex.min.css";
import "./exam.css";
import { requireUser } from "@/lib/auth";
import { renderContent } from "@/lib/content";
import { addViolation, deadlineOf, finalizeAttempt, GAP_MS, getAttempt, GRACE_MS, touchAttempt } from "@/lib/exam-server";
import ExamClient from "./ExamClient";

export const dynamic = "force-dynamic";

export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("student");
  const testId = Number((await params).id);
  if (!Number.isInteger(testId)) notFound();

  const attempt = await getAttempt(user.id, testId);
  if (!attempt) redirect(`/bai/${testId}/chuan-bi`);
  if (!attempt.submittedAt && Date.now() > deadlineOf(attempt) + GRACE_MS) await finalizeAttempt(attempt);
  if (attempt.submittedAt) redirect(`/bai/${testId}/ket-qua`);

  // Đóng tab hoặc tải lại trang rồi quay lại sau một lúc: tính là rời trang
  const now = Date.now();
  if (attempt.lastSeen && now - attempt.lastSeen > GAP_MS) await addViolation(attempt, now - attempt.lastSeen, "roi-trang", now);
  await touchAttempt(attempt);

  return (
    <ExamClient
      testId={testId}
      title={attempt.title}
      content={renderContent(attempt.content)}
      sessionMode={attempt.sessionMode}
      durationMin={attempt.durationMin}
      startedAt={attempt.startedAt}
      initialSkips={attempt.skips.map((x) => (Number.isNaN(x) ? null : x))}
      initialAnswers={attempt.answers}
      initialWarnings={attempt.violations.length}
      serverNow={Date.now()}
    />
  );
}
