import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";

export default async function Home() {
  const user = await getUser();
  if (!user) redirect("/dang-nhap");
  redirect(user.role === "teacher" ? "/giao-vien" : "/trang-chu");
}
