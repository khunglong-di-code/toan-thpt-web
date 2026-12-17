import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import RegisterForm from "./RegisterForm";

export default async function RegisterPage() {
  if (await getUser()) redirect("/");
  return (
    <main className="auth-wrap">
      <div className="auth-card">
        <h1>Tạo tài khoản</h1>
        <p className="sub">Đăng ký để làm bài kiểm tra Toán THPT</p>
        <RegisterForm />
      </div>
    </main>
  );
}
