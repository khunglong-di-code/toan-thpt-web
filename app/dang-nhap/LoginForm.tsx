"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type FormState } from "../actions";
import PasswordInput from "@/components/PasswordInput";

export default function LoginForm({ defaultEmail }: { defaultEmail: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, {});
  const email = state.values?.email ?? defaultEmail;
  return (
    <form action={action} noValidate>
      {state.error && <div className="alert alert-error" role="alert">{state.error}</div>}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" autoCapitalize="none" defaultValue={email} key={email} required />
      </div>
      <div className="field">
        <label htmlFor="password">Mật khẩu</label>
        <PasswordInput id="password" name="password" autoComplete="current-password" key={state.error} />
      </div>
      <button className="btn btn-primary" disabled={pending}>{pending ? "Đang đăng nhập..." : "Đăng nhập"}</button>
      <p className="auth-foot">Chưa có tài khoản? <Link href="/dang-ky">Đăng ký</Link></p>
    </form>
  );
}
