"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction, type FormState } from "../actions";
import PasswordInput from "@/components/PasswordInput";
import { MIN_PASSWORD } from "@/lib/validate";

export default function RegisterForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(registerAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} noValidate>
      {state.error && <div className="alert alert-error">{state.error}</div>}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" autoCapitalize="none" defaultValue={state.values?.email} key={`e${state.values?.email}`} required />
        {fe.email && <div className="err">{fe.email}</div>}
      </div>
      <div className="field">
        <label htmlFor="fullName">Họ và tên</label>
        <input id="fullName" name="fullName" type="text" autoComplete="name" defaultValue={state.values?.fullName} key={`n${state.values?.fullName}`} required />
        {fe.fullName && <div className="err">{fe.fullName}</div>}
      </div>
      <div className="field">
        <label htmlFor="password">Mật khẩu</label>
        <PasswordInput id="password" name="password" autoComplete="new-password" />
        <div className="hint">Ít nhất {MIN_PASSWORD} ký tự, không dấu tiếng Việt.</div>
        {fe.password && <div className="err">{fe.password}</div>}
      </div>
      <div className="field">
        <label htmlFor="confirm">Nhập lại mật khẩu</label>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" />
        {fe.confirm && <div className="err">{fe.confirm}</div>}
      </div>
      <button className="btn btn-primary" disabled={pending}>{pending ? "Đang tạo..." : "Tạo tài khoản"}</button>
      <p className="auth-foot">Đã có tài khoản? <Link href="/dang-nhap">Đăng nhập</Link></p>
    </form>
  );
}
