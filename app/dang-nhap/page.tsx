import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (await getUser()) redirect("/");
  const sp = await searchParams;
  return (
    <main className="auth-wrap">
      <div className="auth-card">
        <h1>Đăng nhập</h1>
        <p className="sub">Luyện đề Toán THPT</p>
        {sp["dang-ky"] === "ok" && <div className="alert alert-success">Tạo tài khoản thành công. Mời bạn đăng nhập.</div>}
        <LoginForm defaultEmail={sp.email ?? ""} />
      </div>
    </main>
  );
}
