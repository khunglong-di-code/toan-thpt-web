import {
  CHOICES,
  P1_COUNT,
  P2_COUNT,
  P2_ITEMS,
  P3_COUNT,
  type AnswerKey,
  type Answers,
  type Choice,
  type PartNo,
} from "./exam";

export type Verdict = "dung" | "sai" | "mot-phan" | "bo-trong";

export type ReviewItem =
  | { part: 1; no: number; verdict: Verdict; points: number; max: number; given?: Choice; correct: Choice }
  | { part: 2; no: number; verdict: Verdict; points: number; max: number; given: (boolean | undefined)[]; correct: boolean[] }
  | { part: 3; no: number; verdict: Verdict; points: number; max: number; given?: string; correct: string };

const P2_POINTS = [0, 0.1, 0.25, 0.5, 1];

function num(s: string | undefined): number | null {
  if (s == null) return null;
  const t = s.trim().replace(",", ".");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Chi tiết từng câu: học sinh trả lời gì, đáp án đúng, được bao nhiêu điểm. */
export function buildReview(raw: Partial<Answers> | null | undefined, key: AnswerKey): ReviewItem[] {
  const a: Answers = { p1: raw?.p1 ?? {}, p2: raw?.p2 ?? {}, p3: raw?.p3 ?? {} };
  const out: ReviewItem[] = [];

  for (let i = 1; i <= P1_COUNT; i++) {
    const given = a.p1[String(i)];
    const correct = key.p1[i - 1];
    const ok = given === correct;
    out.push({ part: 1, no: i, given, correct, max: 0.25, points: ok ? 0.25 : 0, verdict: !given ? "bo-trong" : ok ? "dung" : "sai" });
  }

  for (let i = 1; i <= P2_COUNT; i++) {
    const row = a.p2[String(i)] ?? {};
    const given = P2_ITEMS.map((it) => row[it]);
    const correct = key.p2[i - 1];
    const right = given.filter((g, j) => g != null && g === correct[j]).length;
    const answered = given.filter((g) => g != null).length;
    out.push({
      part: 2, no: i, given, correct, max: 1, points: P2_POINTS[right],
      verdict: answered === 0 ? "bo-trong" : right === 4 ? "dung" : right === 0 ? "sai" : "mot-phan",
    });
  }

  for (let i = 1; i <= P3_COUNT; i++) {
    const given = a.p3[String(i)];
    const correct = key.p3[i - 1];
    const w = num(correct);
    const g = num(given);
    const ok = w != null && g != null && Math.abs(w - g) < 1e-9;
    out.push({ part: 3, no: i, given, correct, max: 0.5, points: ok ? 0.5 : 0, verdict: !given ? "bo-trong" : ok ? "dung" : "sai" });
  }
  return out;
}

export const letter = (c: Choice) => CHOICES.indexOf(c);
export const partOf = (items: ReviewItem[], p: PartNo) => items.filter((x) => x.part === p);
