import "server-only";
import katex from "katex";
import type { PartNo } from "./exam";

// Nội dung đề lưu trong cột tests.content
export type Question = {
  stem: string; // văn bản có công thức trong $...$ hoặc $$...$$
  choices?: string[]; // Phần I: 4 phương án A-D
  statements?: string[]; // Phần II: 4 mệnh đề a-d
};
export type TestContent =
  | { kind: "latex"; parts: Record<PartNo, Question[]>; images?: Record<string, string> } // images: tên ảnh -> đường dẫn
  | { kind: "pdf"; url: string };

// Đề đã chuyển sang HTML để gửi xuống trình duyệt
export type RenderedQuestion = { stem: string; choices?: string[]; statements?: string[] };
export type RenderedContent =
  | { kind: "latex"; parts: Record<PartNo, RenderedQuestion[]> }
  | { kind: "pdf"; url: string }
  | { kind: "empty" };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function math(tex: string, display: boolean) {
  try {
    return katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: "ignore", output: "html" });
  } catch {
    return `<code>${esc(tex)}</code>`;
  }
}

// Lệnh văn bản thường gặp trong đề LaTeX
function textCommands(s: string) {
  return s
    .replace(/\\textbf\{([^{}]*)\}/g, "<b>$1</b>")
    .replace(/\\textit\{([^{}]*)\}/g, "<i>$1</i>")
    .replace(/\\emph\{([^{}]*)\}/g, "<i>$1</i>")
    .replace(/\\(?:newline|\\)/g, "<br>")
    .replace(/~/g, "&nbsp;");
}

export const IMG_RE = /\\hinh\s*\{([^{}]+)\}/g;

/** Chuyển một đoạn văn bản có công thức LaTeX và \hinh{tên ảnh} thành HTML. */
export function renderRich(src: string, images: Record<string, string> = {}): string {
  const pieces = src.split(/\\hinh\s*\{([^{}]+)\}/);
  return pieces
    .map((piece, i) => {
      if (i % 2 === 0) return renderText(piece);
      const url = images[piece.trim().toLowerCase()];
      return url
        ? `<span class="q-img"><img src="${url}" alt="Hình minh họa" loading="lazy"></span>`
        : `<i>[thiếu ảnh ${esc(piece)}]</i>`;
    })
    .join("");
}

function renderText(src: string): string {
  const out: string[] = [];
  const re = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$((?:\\\$|[^$])+?)\$|\\\(([\s\S]+?)\\\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    out.push(textCommands(esc(src.slice(last, m.index))));
    if (m[1] != null || m[2] != null) out.push(math((m[1] ?? m[2]).trim(), true));
    else out.push(math((m[3] ?? m[4]).trim(), false));
    last = re.lastIndex;
  }
  out.push(textCommands(esc(src.slice(last))));
  return out
    .join("")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/\n/g, " ")}</p>`)
    .join("");
}

export function renderContent(c: unknown): RenderedContent {
  const content = c as Partial<TestContent> | null;
  if (content?.kind === "pdf" && typeof content.url === "string") return { kind: "pdf", url: content.url };
  if (content?.kind === "latex" && content.parts) {
    const parts = {} as Record<PartNo, RenderedQuestion[]>;
    const images = content.images ?? {};
    for (const p of [1, 2, 3] as PartNo[]) {
      parts[p] = (content.parts[p] ?? []).map((q) => ({
        stem: renderRich(q.stem ?? "", images),
        choices: q.choices?.map((c) => renderRich(c, images)),
        statements: q.statements?.map((c) => renderRich(c, images)),
      }));
    }
    return { kind: "latex", parts };
  }
  return { kind: "empty" };
}
