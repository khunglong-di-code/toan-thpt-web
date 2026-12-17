import Link from "next/link";
import { logoutAction } from "@/app/actions";
import type { SessionUser } from "@/lib/auth";

export default function Topbar({ user }: { user: SessionUser }) {
  const home = user.role === "teacher" ? "/giao-vien" : "/trang-chu";
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href={home} className="brand">Luyện đề Toán THPT</Link>
        <div className="topbar-user">
          <Link href={home} className="btn btn-ghost" style={{ minHeight: 36, padding: "0 14px" }}>Trang chủ</Link>
          <span>{user.fullName}</span>
          <form action={logoutAction}>
            <button className="btn btn-ghost" style={{ minHeight: 36, padding: "0 14px" }}>Đăng xuất</button>
          </form>
        </div>
      </div>
    </header>
  );
}
