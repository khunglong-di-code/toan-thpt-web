import type { PartNo } from "./exam";
import { P1_COUNT, P2_COUNT, P3_COUNT } from "./exam";
import type { Question } from "./content";

/**
 * Định dạng file đề (xem docs/DE-LATEX.md):
 *   \phan{1} ... \phan{2} ... \phan{3}   chia 3 phần
 *   \cau  bắt đầu một câu
 *   Phần I:  \A \B \C \D  đứng trước 4 phương án
 *   Phần II: \a \b \c \d  đứng trước 4 ý
 */
export function parseTex(src: string): { parts?: Record<PartNo, Question[]>; errors: string[] } {
  const errors: string[] = [];
  // Bỏ chú thích (dòng bắt đầu bằng %) và phần soạn thảo ngoài thân tài liệu
  let text = src.replace(/\r/g, "").replace(/(^|[^\\])%.*$/gm, "$1");
  const body = text.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
  if (body) text = body[1];

  const chunks = text.split(/\\phan\s*\{\s*([123])\s*\}/);
  const raw: Record<PartNo, string> = { 1: "", 2: "", 3: "" };
  for (let i = 1; i < chunks.length; i += 2) raw[Number(chunks[i]) as PartNo] += chunks[i + 1];
  if (chunks.length < 2) return { errors: ["Không tìm thấy \\phan{1}, \\phan{2}, \\phan{3}. Mỗi phần của đề phải bắt đầu bằng dòng \\phan{số phần}."] };

  const parts: Record<PartNo, Question[]> = { 1: [], 2: [], 3: [] };
  const want: Record<PartNo, number> = { 1: P1_COUNT, 2: P2_COUNT, 3: P3_COUNT };

  for (const p of [1, 2, 3] as PartNo[]) {
    const qs = raw[p].split(/\\cau(?![a-zA-Z])/).slice(1);
    qs.forEach((q, idx) => {
      const where = `Phần ${p}, câu ${idx + 1}`;
      if (p === 3) {
        if (!q.trim()) errors.push(`${where}: câu trống.`);
        parts[3].push({ stem: q.trim() });
        return;
      }
      const marks = p === 1 ? ["A", "B", "C", "D"] : ["a", "b", "c", "d"];
      const positions: { k: string; at: number; end: number }[] = [];
      for (const k of marks) {
        const m = new RegExp(`\\\\${k}(?![a-zA-Z])`).exec(q);
        if (!m) {
          errors.push(`${where}: thiếu \\${k}.`);
          return;
        }
        positions.push({ k, at: m.index, end: m.index + m[0].length });
      }
      const sorted = positions.every((x, i) => i === 0 || x.at > positions[i - 1].at);
      if (!sorted) {
        errors.push(`${where}: các lệnh \\${marks.join(" \\")} phải theo đúng thứ tự.`);
        return;
      }
      const stem = q.slice(0, positions[0].at).trim();
      const items = positions.map((x, i) => q.slice(x.end, positions[i + 1]?.at ?? q.length).trim());
      if (!stem) errors.push(`${where}: chưa có nội dung đề.`);
      if (items.some((x) => !x)) errors.push(`${where}: có phương án hoặc ý để trống.`);
      parts[p].push(p === 1 ? { stem, choices: items } : { stem, statements: items });
    });
    if (qs.length !== want[p]) errors.push(`Phần ${p} cần đúng ${want[p]} câu, file có ${qs.length} câu.`);
  }
  return errors.length ? { errors } : { parts, errors };
}

/** Tên các ảnh được gọi bằng \hinh{...} trong đề (chữ thường). */
export function imageNames(parts: Record<PartNo, Question[]>): string[] {
  const names = new Set<string>();
  const scan = (t?: string) => {
    for (const m of (t ?? "").matchAll(/\\hinh\s*\{([^{}]+)\}/g)) names.add(m[1].trim().toLowerCase());
  };
  for (const p of [1, 2, 3] as PartNo[])
    for (const q of parts[p]) {
      scan(q.stem);
      q.choices?.forEach(scan);
      q.statements?.forEach(scan);
    }
  return [...names];
}
