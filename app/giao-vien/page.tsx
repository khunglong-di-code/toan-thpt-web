import { requireUser } from "@/lib/auth";
import Topbar from "@/components/Topbar";

export const dynamic = "force-dynamic";

// Trang giáo viên sẽ được xây ở bước 3
export default async function TeacherHome() {
  const user = await requireUser("teacher");
  return (
    <>
      <Topbar user={user} />
      <main className="container">
        <div className="panel">
          <h1>Trang giáo viên</h1>
          <p>Giao đề, mở lại bài quá hạn và xem bài làm của học sinh sẽ có ở bước 3 của kế hoạch.</p>
        </div>
      </main>
    </>
  );
}
