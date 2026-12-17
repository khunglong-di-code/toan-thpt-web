import { notFound, redirect } from "next/navigation";
import "katex/dist/katex.min.css";
import "./exam.css";
import { requireUser } from "@/lib/auth";
import { renderContent } from "@/lib/content";
import { deadlineOf, finalizeAttempt, getAttempt, GRACE_MS } from "@/lib/exam-server";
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
      serverNow={Date.now()}
    />
  );
}
