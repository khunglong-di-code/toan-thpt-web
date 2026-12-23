import { CHOICES, P2_ITEMS, type PartNo } from "@/lib/exam";
import type { RenderedContent } from "@/lib/content";
import { partOf, type ReviewItem, type Verdict } from "@/lib/review";
import { fmtScore } from "@/lib/format";

const TITLE: Record<PartNo, string> = {
  1: "Phần I - Trắc nghiệm nhiều lựa chọn",
  2: "Phần II - Đúng sai",
  3: "Phần III - Trả lời ngắn",
};
const LABEL: Record<Verdict, string> = { dung: "Đúng", sai: "Sai", "mot-phan": "Đúng một phần", "bo-trong": "Chưa trả lời" };
const sd = (b: boolean | undefined) => (b == null ? "–" : b ? "Đúng" : "Sai");

/**
 * Xem lại bài làm: từng câu đúng hay sai.
 * revealKey = false thì chỉ hiện đúng/sai và điểm, chưa hiện đáp án đúng.
 */
export default function Review({ items, content, revealKey }: { items: ReviewItem[]; content: RenderedContent; revealKey: boolean }) {
  const latex = content.kind === "latex" ? content.parts : null;
  return (
    <div className="review">
      {([1, 2, 3] as PartNo[]).map((p) => {
        const list = partOf(items, p);
        const got = list.reduce((n, x) => n + x.points, 0);
        const max = list.reduce((n, x) => n + x.max, 0);
        return (
          <section key={p} className="rv-part">
            <h2>{TITLE[p]} <span>{fmtScore(Math.round(got * 100) / 100)}/{fmtScore(max)} điểm</span></h2>
            {list.map((it) => {
              const q = latex?.[p][it.no - 1];
              return (
                <article key={it.no} className={`rv-card ${it.verdict}`}>
                  <header>
                    <b>Câu {it.no}</b>
                    <span className={`rv-tag ${it.verdict}`}>{LABEL[it.verdict]}</span>
                    <span className="rv-pts">{it.points > 0 ? "+" : ""}{fmtScore(it.points)} / {fmtScore(it.max)}</span>
                  </header>
                  {q && <div className="rv-stem" dangerouslySetInnerHTML={{ __html: q.stem }} />}

                  {it.part === 1 && (
                    <div className="rv-choices">
                      {CHOICES.map((c, j) => {
                        const chosen = it.given === c;
                        const isKey = revealKey && it.correct === c;
                        const cls = chosen ? (it.verdict === "dung" ? "chosen ok" : "chosen bad") : isKey ? "key" : "";
                        return (
                          <div key={c} className={`rv-choice ${cls}`}>
                            <b>{c}.</b>{" "}
                            {q?.choices ? <span dangerouslySetInnerHTML={{ __html: q.choices[j] }} /> : null}
                            {chosen && <em> (bạn chọn)</em>}
                            {isKey && !chosen && <em> (đáp án đúng)</em>}
                          </div>
                        );
                      })}
                      {!it.given && <div className="rv-note">Bạn chưa chọn đáp án.{revealKey ? ` Đáp án đúng: ${it.correct}.` : ""}</div>}
                    </div>
                  )}

                  {it.part === 2 && (
                    <table className="rv-table">
                      <thead><tr><th>Ý</th><th></th><th>Bạn chọn</th>{revealKey && <th>Đáp án</th>}<th></th></tr></thead>
                      <tbody>
                        {P2_ITEMS.map((id, j) => {
                          const g = it.given[j];
                          const ok = g != null && g === it.correct[j];
                          return (
                            <tr key={id} className={g == null ? "skip" : ok ? "ok" : "bad"}>
                              <td><b>{id})</b></td>
                              <td>{q?.statements ? <span dangerouslySetInnerHTML={{ __html: q.statements[j] }} /> : null}</td>
                              <td>{sd(g)}</td>
                              {revealKey && <td>{sd(it.correct[j])}</td>}
                              <td>{g == null ? "" : ok ? "✓" : "✗"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}

                  {it.part === 3 && (
                    <div className="rv-short">
                      <div>Bạn trả lời: <b>{it.given || "chưa trả lời"}</b></div>
                      {revealKey && <div>Đáp án đúng: <b>{it.correct}</b></div>}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
