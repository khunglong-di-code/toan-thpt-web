"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { EMAIL_RE, MIN_PASSWORD, PASSWORD_ALLOWED } from "@/lib/validate";

export type FormState = {
  error?: string;
  fieldErrors?: Partial<Record<"email" | "fullName" | "password" | "confirm", string>>;
  values?: { email?: string; fullName?: string };
};

export async function registerAction(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const fullName = String(form.get("fullName") ?? "").trim().replace(/\s+/g, " ");
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  const fe: FormState["fieldErrors"] = {};

  if (!EMAIL_RE.test(email)) fe.email = "Email không hợp lệ.";
  if (fullName.length < 2) fe.fullName = "Vui lòng nhập họ và tên.";
  if (!PASSWORD_ALLOWED.test(password)) fe.password = "Mật khẩu không được chứa dấu tiếng Việt hoặc khoảng trắng.";
  else if (password.length < MIN_PASSWORD) fe.password = `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự.`;
  if (confirm !== password) fe.confirm = "Mật khẩu nhập lại không khớp.";

  const values = { email, fullName };
  if (Object.keys(fe).length) return { fieldErrors: fe, values };

  const exists = await query(`SELECT 1 FROM users WHERE email = $1`, [email]);
  if (exists.length) return { fieldErrors: { email: "Email này đã được đăng ký." }, values };

  const hash = await bcrypt.hash(password, 10);
  await query(`INSERT INTO users (email, full_name, password_hash) VALUES ($1, $2, $3)`, [email, fullName, hash]);
  redirect(`/dang-nhap?dang-ky=ok&email=${encodeURIComponent(email)}`);
}

export async function loginAction(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const values = { email };

  if (!email || !password) return { error: "Vui lòng nhập email và mật khẩu.", values };

  const rows = await query<{ id: number; password_hash: string; role: string }>(
    `SELECT id, password_hash, role FROM users WHERE email = $1`,
    [email],
  );
  const user = rows[0];
  if (!user) return { error: "Email này chưa được đăng ký.", values };
  if (!(await bcrypt.compare(password, user.password_hash))) return { error: "Mật khẩu không đúng.", values };

  await createSession(user.id);
  redirect(user.role === "teacher" ? "/giao-vien" : "/trang-chu");
}

export async function logoutAction() {
  await destroySession();
  redirect("/dang-nhap");
}
