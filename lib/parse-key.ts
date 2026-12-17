import type { AnswerKey, Choice } from "./exam";
import { P1_COUNT, P2_COUNT, P3_COUNT } from "./exam";

const norm = (s: string) => s.trim();

/** Đọc đáp án từ 3 ô văn bản của giáo viên. */
export function parseKey(p1: string, p2: string, p3: string): { key?: AnswerKey; errors: string[] } {
  const errors: string[] = [];

  const a1 = norm(p1).toUpperCase().split(/[\s,;]+/).filter(Boolean);
  // Cho phép dán liền như "BBCCAB..." 
  const letters = a1.length === 1 && a1[0].length > 1 ? a1[0].split("") : a1;
  if (letters.length !== P1_COUNT || !letters.every((c) => "ABCD".includes(c) && c.length === 1))
    errors.push(`Phần I cần đúng ${P1_COUNT} đáp án A, B, C hoặc D (đang có ${letters.length}).`);

  const rows = norm(p2).split(/\n+/).map((r) => r.trim()).filter(Boolean);
  const a2 = rows.map((r) =>
    r.toUpperCase().replace(/[^ĐDS]/g, "").split("").map((c) => c === "Đ" || c === "D"),
  );
  if (rows.length !== P2_COUNT || a2.some((r, i) => r.length !== 4 || rows[i].toUpperCase().replace(/[^ĐDS]/g, "").length !== 4))
    errors.push(`Phần II cần đúng ${P2_COUNT} dòng, mỗi dòng 4 ký tự Đ hoặc S, ví dụ ĐSĐĐ.`);

  const a3 = norm(p3).split(/[\s;]+/).filter(Boolean);
  const okNum = (s: string) => /^-?\d{1,4}([,.]\d{1,4})?$/.test(s) && s.replace(/[^0-9]/g, "").length <= 4;
  if (a3.length !== P3_COUNT || !a3.every(okNum))
    errors.push(`Phần III cần đúng ${P3_COUNT} đáp án số (tối đa 4 chữ số), cách nhau bằng dấu cách, ví dụ: 2 -3 0,25 12 7 1,5.`);

  if (errors.length) return { errors };
  return { key: { p1: letters as Choice[], p2: a2, p3: a3.map((s) => s.replace(".", ",")) }, errors };
}

export function keyToText(key: AnswerKey) {
  return {
    p1: key.p1.join(" "),
    p2: key.p2.map((r) => r.map((b) => (b ? "Đ" : "S")).join("")).join("\n"),
    p3: key.p3.join(" "),
  };
}
