import Link from "next/link";
import { logoutAction } from "@/app/actions";
import type { SessionUser } from "@/lib/auth";

export default function Topbar({ user }: { user: SessionUser }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand">Luyện đề Toán THPT</Link>
        <div className="topbar-user">
          <span>{user.fullName}</span>
          <form action={logoutAction}>
            <button className="btn btn-ghost" style={{ minHeight: 36, padding: "0 14px" }}>Đăng xuất</button>
          </form>
        </div>
      </div>
    </header>
  );
}
