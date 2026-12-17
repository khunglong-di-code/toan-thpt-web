// Logic dùng chung cho cả máy chủ và trình duyệt: cấu trúc đề, session, chấm điểm.

export const P1_COUNT = 12;
export const P2_COUNT = 4;
export const P3_COUNT = 6;
export const P2_ITEMS = ["a", "b", "c", "d"] as const;
export type P2Item = (typeof P2_ITEMS)[number];
export const CHOICES = ["A", "B", "C", "D"] as const;
export type Choice = (typeof CHOICES)[number];

export type PartNo = 1 | 2 | 3;

export const PART_TITLES: Record<PartNo, string> = {
  1: `PHẦN I - THÍ SINH TRẢ LỜI CÂU 1 ĐẾN ${P1_COUNT}, MỖI CÂU CHỈ CHỌN 1 PHƯƠNG ÁN`,
  2: `PHẦN II - THÍ SINH TRẢ LỜI CÂU 1 ĐẾN ${P2_COUNT}, MỖI Ý a), b), c), d) CHỌN ĐÚNG HOẶC SAI`,
  3: `PHẦN III - THÍ SINH TRẢ LỜI CÂU 1 ĐẾN ${P3_COUNT}, GHI SỐ VÀO Ô TRẢ LỜI`,
};

// Bài làm của học sinh
export type Answers = {
  p1: Partial<Record<string, Choice>>; // "1".."12" -> "A".."D"
  p2: Partial<Record<string, Partial<Record<P2Item, boolean>>>>; // "1".."4" -> {a: true (Đúng) | false (Sai)}
  p3: Partial<Record<string, string>>; // "1".."6" -> "-1,5"
};
export const emptyAnswers = (): Answers => ({ p1: {}, p2: {}, p3: {} });

// Đáp án do giáo viên nhập
export type AnswerKey = {
  p1: Choice[]; // 12 phần tử
  p2: boolean[][]; // 4 x 4
  p3: string[]; // 6 phần tử
};

// ---------- Session ----------

export type SessionDef = { code: string; part: PartNo | "all"; kind: "solve" | "review"; minutes: number; label: string };

export const SESSIONS: SessionDef[] = [
  { code: "1.1", part: 1, kind: "solve", minutes: 10, label: "giải đề Phần I" },
  { code: "1.2", part: 1, kind: "review", minutes: 5, label: "xem lại bài làm Phần I" },
  { code: "2.1", part: 2, kind: "solve", minutes: 25, label: "giải đề Phần II" },
  { code: "2.2", part: 2, kind: "review", minutes: 5, label: "xem lại bài làm Phần II" },
  { code: "3.1", part: 3, kind: "solve", minutes: 35, label: "giải đề Phần III" },
  // Session cuối: phần thời gian còn lại đến hết giờ, mở khóa tất cả các phần
  { code: "3.2", part: "all", kind: "review", minutes: 0, label: "xem lại toàn bộ bài làm" },
];

export type SessionWindow = SessionDef & { index: number; start: number; end: number };

/**
 * Tính khung giờ của từng session từ giờ bắt đầu và các lần "Bỏ qua session".
 * skips[i] là thời điểm (ms) học sinh bỏ qua session i. Thời lượng các session sau không đổi,
 * thời gian dư dồn hết vào session cuối (3.2).
 */
export function sessionWindows(startedAt: number, totalMinutes: number, skips: number[]): SessionWindow[] {
  const deadline = startedAt + totalMinutes * 60_000;
  const out: SessionWindow[] = [];
  let t = startedAt;
  SESSIONS.forEach((s, i) => {
    const last = i === SESSIONS.length - 1;
    let end = last ? deadline : Math.min(t + s.minutes * 60_000, deadline);
    const skip = skips[i];
    if (!last && skip != null && skip >= t && skip < end) end = skip;
    out.push({ ...s, index: i, start: t, end });
    t = end;
  });
  return out;
}

export function currentSession(windows: SessionWindow[], now: number): SessionWindow {
  return windows.find((w) => now < w.end) ?? windows[windows.length - 1];
}

/** Các phần được phép xem và sửa tại thời điểm hiện tại. */
export function unlockedParts(sessionMode: boolean, session: SessionWindow | null): PartNo[] {
  if (!sessionMode || !session || session.part === "all") return [1, 2, 3];
  return [session.part];
}

// ---------- Phần III: ô nhập số ----------

/** Giữ lại tối đa 4 chữ số, 1 dấu âm ở đầu, 1 dấu phẩy. Dấu chấm được đổi thành dấu phẩy. */
export function sanitizeShortAnswer(raw: string): string {
  let s = raw.replace(/\./g, ",").replace(/[^0-9,\-]/g, "");
  const neg = s.startsWith("-");
  s = s.replace(/-/g, "");
  const firstComma = s.indexOf(",");
  if (firstComma >= 0) s = s.slice(0, firstComma + 1) + s.slice(firstComma + 1).replace(/,/g, "");
  let digits = 0;
  let out = "";
  for (const ch of s) {
    if (ch === ",") out += ch;
    else if (digits < 4) {
      out += ch;
      digits++;
    }
  }
  return (neg ? "-" : "") + out;
}

function toNumber(s: string | undefined): number | null {
  if (s == null) return null;
  const t = s.trim().replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(t) && !/^-?\d+\.$/.test(t) && !/^-?\.\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

// ---------- Chấm điểm (thang điểm của Bộ GD&ĐT) ----------

const P2_POINTS = [0, 0.1, 0.25, 0.5, 1];

export function grade(raw: Partial<Answers> | null | undefined, key: AnswerKey) {
  // Bài làm có thể thiếu phần (ví dụ bài chưa trả lời câu nào): coi như để trống
  const answers: Answers = { p1: raw?.p1 ?? {}, p2: raw?.p2 ?? {}, p3: raw?.p3 ?? {} };
  let p1 = 0;
  key.p1.forEach((c, i) => {
    if (answers.p1[String(i + 1)] === c) p1 += 0.25;
  });

  let p2 = 0;
  key.p2.forEach((row, i) => {
    const a = answers.p2[String(i + 1)] ?? {};
    const correct = P2_ITEMS.filter((it, j) => a[it] != null && a[it] === row[j]).length;
    p2 += P2_POINTS[correct];
  });

  let p3 = 0;
  key.p3.forEach((v, i) => {
    const want = toNumber(v);
    const got = toNumber(answers.p3[String(i + 1)]);
    if (want != null && got != null && Math.abs(want - got) < 1e-9) p3 += 0.5;
  });

  const round = (n: number) => Math.round(n * 100) / 100;
  return { p1: round(p1), p2: round(p2), p3: round(p3), total: round(p1 + p2 + p3) };
}

/** Ghép bài làm mới vào bài cũ, chỉ nhận thay đổi ở các phần đang mở khóa. */
export function mergeAnswers(prev: Answers, next: Answers, allowed: PartNo[]): Answers {
  return {
    p1: allowed.includes(1) ? cleanP1(next.p1) : prev.p1,
    p2: allowed.includes(2) ? cleanP2(next.p2) : prev.p2,
    p3: allowed.includes(3) ? cleanP3(next.p3) : prev.p3,
  };
}

function cleanP1(v: unknown): Answers["p1"] {
  const out: Answers["p1"] = {};
  if (v && typeof v === "object")
    for (let i = 1; i <= P1_COUNT; i++) {
      const c = (v as Record<string, unknown>)[String(i)];
      if (typeof c === "string" && (CHOICES as readonly string[]).includes(c)) out[String(i)] = c as Choice;
    }
  return out;
}
function cleanP2(v: unknown): Answers["p2"] {
  const out: Answers["p2"] = {};
  if (v && typeof v === "object")
    for (let i = 1; i <= P2_COUNT; i++) {
      const q = (v as Record<string, unknown>)[String(i)];
      if (!q || typeof q !== "object") continue;
      const row: Partial<Record<P2Item, boolean>> = {};
      for (const it of P2_ITEMS) {
        const b = (q as Record<string, unknown>)[it];
        if (typeof b === "boolean") row[it] = b;
      }
      out[String(i)] = row;
    }
  return out;
}
function cleanP3(v: unknown): Answers["p3"] {
  const out: Answers["p3"] = {};
  if (v && typeof v === "object")
    for (let i = 1; i <= P3_COUNT; i++) {
      const s = (v as Record<string, unknown>)[String(i)];
      if (typeof s === "string" && s !== "") out[String(i)] = sanitizeShortAnswer(s);
    }
  return out;
}

export function countAnswered(a: Answers) {
  const p1 = Object.keys(a.p1).length;
  const p2 = Object.values(a.p2).reduce((n, q) => n + Object.keys(q ?? {}).length, 0);
  const p3 = Object.values(a.p3).filter((s) => s && s !== "-" && s !== ",").length;
  return { p1, p2, p3, missing: P1_COUNT - p1 + (P2_COUNT * 4 - p2) + (P3_COUNT - p3) };
}

export function fmtClock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
