import { getUser } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getUser())) return new Response("Chưa đăng nhập", { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("Không tìm thấy", { status: 404 });
  const rows = await query<{ mime: string; data_b64: string }>(`SELECT mime, data_b64 FROM files WHERE id = $1`, [id]);
  if (!rows[0]) return new Response("Không tìm thấy", { status: 404 });
  return new Response(Buffer.from(rows[0].data_b64, "base64"), {
    headers: { "Content-Type": rows[0].mime, "Content-Disposition": "inline", "Cache-Control": "private, max-age=3600" },
  });
}
