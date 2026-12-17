import { requireUser } from "@/lib/auth";
import { listTestsForStudent } from "@/lib/tests";
import Topbar from "@/components/Topbar";
import TestList from "./TestList";

export const dynamic = "force-dynamic";

export default async function StudentHome() {
  const user = await requireUser("student");
  const tests = await listTestsForStudent(user.id);
  const todo = tests.filter((t) => t.status === "chua-lam").length;
  return (
    <>
      <Topbar user={user} />
      <main className="container">
        <div className="page-head">
          <div>
            <h1>Bài kiểm tra của bạn</h1>
            <p>{todo > 0 ? `Bạn còn ${todo} bài chưa làm.` : "Bạn đã làm hết các bài đang mở."}</p>
          </div>
        </div>
        <TestList tests={tests} />
      </main>
    </>
  );
}
