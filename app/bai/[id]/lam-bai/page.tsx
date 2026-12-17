import Link from "next/link";
import Topbar from "@/components/Topbar";
import { loadTest } from "../load";

export const dynamic = "force-dynamic";

// Màn hình làm bài thật sẽ được xây ở bước 2
export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, test } = await loadTest(params, "open");
  return (
    <>
      <Topbar user={user} />
      <main className="container">
        <div className="panel" style={{ textAlign: "center" }}>
          <h1>{test.title}</h1>
          <p>Màn hình làm bài đang được xây dựng (bước 2 của kế hoạch).</p>
          <div className="actions" style={{ justifyContent: "center" }}>
            <Link href="/trang-chu" className="btn btn-ghost">Về trang chủ</Link>
          </div>
        </div>
      </main>
    </>
  );
}
