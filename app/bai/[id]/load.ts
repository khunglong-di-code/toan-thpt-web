import "server-only";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getTestForStudent } from "@/lib/tests";

// Lấy bài cho học sinh; nếu bài không ở trạng thái mong muốn thì chuyển về đúng trang
export async function loadTest(params: Promise<{ id: string }>, want: "open" | "done") {
  const user = await requireUser("student");
  const { id } = await params;
  const test = await getTestForStudent(user.id, Number(id));
  if (!test) notFound();
  if (want === "open" && test.status === "da-lam") redirect(`/bai/${test.id}/ket-qua`);
  if (want === "open" && test.status !== "chua-lam") redirect("/trang-chu");
  if (want === "open" && test.inProgress) redirect(`/bai/${test.id}/lam-bai`);
  if (want === "done" && test.status !== "da-lam") redirect("/trang-chu");
  return { user, test };
}
