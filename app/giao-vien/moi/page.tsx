import Link from "next/link";
import { requireUser } from "@/lib/auth";
import Topbar from "@/components/Topbar";
import TestForm from "../TestForm";
import { createTestAction } from "../actions";
import { defaultDue, isoToLocal } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function NewTest() {
  const user = await requireUser("teacher");
  return (
    <>
      <Topbar user={user} />
      <main className="container">
        <Link href="/giao-vien" className="backlink">← Các bài đã giao</Link>
        <div className="page-head"><h1>Giao bài mới</h1></div>
        <TestForm
          action={createTestAction}
          mode="create"
          initial={{ title: "", openAt: isoToLocal(new Date()), dueAt: defaultDue(7), sessionMode: false }}
        />
      </main>
    </>
  );
}
