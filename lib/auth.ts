import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { query } from "./db";

const COOKIE = "phien";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 ngày

export type SessionUser = { id: number; email: string; fullName: string; role: "student" | "teacher" };

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) {
    if (process.env.VERCEL || process.env.DATABASE_URL) throw new Error("Thiếu AUTH_SECRET");
    return new TextEncoder().encode("chi-dung-khi-chay-thu-tai-may");
  }
  return new TextEncoder().encode(s);
}

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function getUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const rows = await query<{ id: number; email: string; full_name: string; role: string }>(
      `SELECT id, email, full_name, role FROM users WHERE id = $1`,
      [payload.uid],
    );
    if (!rows[0]) return null;
    const u = rows[0];
    return { id: u.id, email: u.email, fullName: u.full_name, role: u.role === "teacher" ? "teacher" : "student" };
  } catch {
    return null;
  }
}

export async function requireUser(role?: SessionUser["role"]) {
  const user = await getUser();
  if (!user) redirect("/dang-nhap");
  if (role && user.role !== role) redirect(user.role === "teacher" ? "/giao-vien" : "/trang-chu");
  return user;
}
