"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { imageNames, parseTex } from "@/lib/parse-tex";
import { parseKey } from "@/lib/parse-key";
import { grade, type Answers } from "@/lib/exam";
import { localToIso } from "@/lib/time";
import type { TestContent } from "@/lib/content";

export type TeacherFormState = { errors?: string[]; ok?: boolean };

const MAX_PDF = 3 * 1024 * 1024;
const MAX_IMG = 1024 * 1024;
const MAX_IMG_TOTAL = 3 * 1024 * 1024;

function imageMime(b: Buffer): string | null {
  if (b.length > 12 && b[0] === 0x89 && b.subarray(1, 4).toString() === "PNG") return "image/png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

export async function createTestAction(_prev: TeacherFormState, form: FormData): Promise<TeacherFormState> {
  await requireUser("teacher");
  const errors: string[] = [];

  const title = String(form.get("title") ?? "").trim();
  const openAt = localToIso(String(form.get("openAt") ?? ""));
  const dueAt = localToIso(String(form.get("dueAt") ?? ""));
  const sessionMode = form.get("sessionMode") === "1";
  const format = String(form.get("format") ?? "latex");
  const reveal = form.get("reveal") === "now" ? "now" : "after_due";

  if (!title) errors.push("Chưa nhập tên bài kiểm tra.");
  if (!openAt) errors.push("Ngày giờ mở bài không hợp lệ.");
  if (!dueAt) errors.push("Hạn nộp không hợp lệ.");
  if (openAt && dueAt && Date.parse(dueAt) <= Date.parse(openAt)) errors.push("Hạn nộp phải sau giờ mở bài.");

  const key = parseKey(String(form.get("key1") ?? ""), String(form.get("key2") ?? ""), String(form.get("key3") ?? ""));
  errors.push(...key.errors);

  let content: TestContent | null = null;
  const uploaded: { key: string; name: string; mime: string; b64: string }[] = [];
  let pdf: { name: string; b64: string } | null = null;
  if (format === "pdf") {
    const f = form.get("pdf");
    if (!(f instanceof File) || f.size === 0) errors.push("Chưa chọn file PDF.");
    else if (f.size > MAX_PDF) errors.push("File PDF lớn hơn 3 MB. Hãy nén bớt rồi tải lại.");
    else {
      const buf = Buffer.from(await f.arrayBuffer());
      if (buf.subarray(0, 5).toString() !== "%PDF-") errors.push("File tải lên không phải PDF.");
      else pdf = { name: f.name.slice(0, 120), b64: buf.toString("base64") };
    }
  } else {
    const f = form.get("texFile");
    let src = String(form.get("texText") ?? "");
    if (f instanceof File && f.size > 0) {
      if (f.size > 1024 * 1024) errors.push("File .tex lớn hơn 1 MB.");
      else src = await f.text();
    }
    if (!src.trim()) errors.push("Chưa có nội dung đề LaTeX (dán vào ô hoặc tải file .tex).");
    else {
      const r = parseTex(src);
      errors.push(...r.errors);
      if (r.parts) {
        content = { kind: "latex", parts: r.parts, images: {} };
        // Ảnh minh họa: tên file phải khớp với \hinh{tên} trong đề
        const files = form.getAll("images").filter((x): x is File => x instanceof File && x.size > 0);
        let total = 0;
        for (const f of files) {
          total += f.size;
          if (f.size > MAX_IMG) errors.push(`Ảnh "${f.name}" lớn hơn 1 MB. Hãy giảm kích thước rồi tải lại.`);
          else {
            const buf = Buffer.from(await f.arrayBuffer());
            const mime = imageMime(buf);
            if (!mime) errors.push(`File "${f.name}" không phải ảnh PNG, JPG hoặc WEBP.`);
            else uploaded.push({ key: f.name.trim().toLowerCase(), name: f.name.slice(0, 120), mime, b64: buf.toString("base64") });
          }
        }
        if (total > MAX_IMG_TOTAL) errors.push("Tổng dung lượng ảnh vượt quá 3 MB.");
        const have = new Set(uploaded.map((u) => u.key));
        const missing = imageNames(r.parts).filter((n) => !have.has(n));
        if (missing.length) errors.push(`Đề dùng \\hinh{...} nhưng chưa tải ảnh: ${missing.join(", ")}.`);
      }
    }
  }

  if (errors.length || !key.key) return { errors };

  if (content?.kind === "latex") {
    const used = new Set(imageNames(content.parts));
    for (const u of uploaded) {
      if (!used.has(u.key)) continue;
      const rows = await query<{ id: number }>(
        `INSERT INTO files (name, mime, data_b64) VALUES ($1, $2, $3) RETURNING id`,
        [u.name, u.mime, u.b64],
      );
      content.images![u.key] = `/api/de/${rows[0].id}`;
    }
  }

  if (pdf) {
    const rows = await query<{ id: number }>(
      `INSERT INTO files (name, mime, data_b64) VALUES ($1, 'application/pdf', $2) RETURNING id`,
      [pdf.name, pdf.b64],
    );
    content = { kind: "pdf", url: `/api/de/${rows[0].id}` };
  }

  const rows = await query<{ id: number }>(
    `INSERT INTO tests (title, assigned_at, open_at, due_at, session_mode, content, answer_key, reveal_key)
     VALUES ($1, now(), $2, $3, $4, $5, $6, $7) RETURNING id`,
    [title, openAt, dueAt, sessionMode, JSON.stringify(content), JSON.stringify(key.key), reveal],
  );
  revalidatePath("/giao-vien");
  redirect(`/giao-vien/bai/${rows[0].id}?moi=1`);
}

export async function updateTestAction(testId: number, _prev: TeacherFormState, form: FormData): Promise<TeacherFormState> {
  await requireUser("teacher");
  const title = String(form.get("title") ?? "").trim();
  const openAt = localToIso(String(form.get("openAt") ?? ""));
  const dueAt = localToIso(String(form.get("dueAt") ?? ""));
  const sessionMode = form.get("sessionMode") === "1";
  const reveal = form.get("reveal") === "now" ? "now" : "after_due";
  const errors: string[] = [];
  if (!title) errors.push("Chưa nhập tên bài kiểm tra.");
  if (!openAt || !dueAt) errors.push("Ngày giờ không hợp lệ.");
  else if (Date.parse(dueAt) <= Date.parse(openAt)) errors.push("Hạn nộp phải sau giờ mở bài.");
  const key = parseKey(String(form.get("key1") ?? ""), String(form.get("key2") ?? ""), String(form.get("key3") ?? ""));
  errors.push(...key.errors);
  if (errors.length || !key.key) return { errors };
  await query(
    `UPDATE tests SET title = $1, open_at = $2, due_at = $3, session_mode = $4, answer_key = $5, reveal_key = $6 WHERE id = $7`,
    [title, openAt, dueAt, sessionMode, JSON.stringify(key.key), reveal, testId],
  );
  // Đổi đáp án thì chấm lại các bài đã nộp
  const subs = await query<{ id: number; answers: Answers | null }>(
    `SELECT id, answers FROM submissions WHERE test_id = $1 AND submitted_at IS NOT NULL`,
    [testId],
  );
  for (const sub of subs) {
    const total = grade({ p1: {}, p2: {}, p3: {}, ...(sub.answers ?? {}) }, key.key).total;
    await query(`UPDATE submissions SET score = $1 WHERE id = $2`, [total, sub.id]);
  }
  revalidatePath(`/giao-vien/bai/${testId}`);
  return { ok: true };
}

export async function reopenAction(testId: number, userId: number, form: FormData) {
  await requireUser("teacher");
  const due = localToIso(String(form.get("due") ?? ""));
  if (!due || Date.parse(due) <= Date.now()) return;
  await query(
    `INSERT INTO test_overrides (test_id, user_id, due_at) VALUES ($1, $2, $3)
     ON CONFLICT (test_id, user_id) DO UPDATE SET due_at = EXCLUDED.due_at`,
    [testId, userId, due],
  );
  revalidatePath(`/giao-vien/bai/${testId}`);
}

export async function deleteTestAction(testId: number) {
  await requireUser("teacher");
  await query(`DELETE FROM tests WHERE id = $1`, [testId]);
  revalidatePath("/giao-vien");
  redirect("/giao-vien");
}
