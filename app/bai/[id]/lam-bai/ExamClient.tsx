"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { RenderedContent } from "@/lib/content";
import {
  CHOICES,
  P1_COUNT,
  P2_COUNT,
  P2_ITEMS,
  P3_COUNT,
  PART_TITLES,
  SESSIONS,
  countAnswered,
  currentSession,
  fmtClock,
  sanitizeShortAnswer,
  sessionWindows,
  unlockedParts,
  type Answers,
  type Choice,
  type P2Item,
  type PartNo,
} from "@/lib/exam";
import { ping, reportAway, saveAnswers, skipSession, submitExam } from "./actions";

type Props = {
  testId: number;
  title: string;
  content: RenderedContent;
  sessionMode: boolean;
  durationMin: number;
  startedAt: number;
  initialSkips: (number | null)[];
  initialAnswers: Answers;
  initialWarnings: number;
  serverNow: number;
};

const ROMAN: Record<PartNo, string> = { 1: "I", 2: "II", 3: "III" };

export default function ExamClient(props: Props) {
  const { testId, title, content, sessionMode, durationMin, startedAt } = props;
  const router = useRouter();

  // Đồng hồ theo giờ máy chủ để học sinh không chỉnh giờ máy được
  const offset = useRef(props.serverNow - Date.now());
  const [now, setNow] = useState(props.serverNow);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + offset.current), 250);
    return () => clearInterval(id);
  }, []);

  const [answers, setAnswers] = useState<Answers>(props.initialAnswers);
  const [skips, setSkips] = useState<(number | null)[]>(props.initialSkips);
  const deadline = startedAt + durationMin * 60_000;

  const windows = useMemo(
    () => sessionWindows(startedAt, durationMin, skips.map((x) => (x == null ? undefined : x)) as number[]),
    [startedAt, durationMin, skips],
  );
  const session = sessionMode ? currentSession(windows, now) : null;
  const unlocked = unlockedParts(sessionMode, session);
  const nextSession = session ? windows[session.index + 1] : undefined;

  const [tab, setTab] = useState<PartNo>(unlocked[0]);
  // Khi sang session mới thì tự chuyển tới phần của session đó
  const sessionIdx = session?.index ?? -1;
  useEffect(() => {
    if (session && session.part !== "all") setTab(session.part);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionIdx]);

  // ---------- Lưu tự động ----------
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const dirty = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const finished = useRef(false);

  const flush = useCallback(async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    if (!dirty.current || finished.current) return;
    dirty.current = false;
    setSaveState("saving");
    try {
      const r = await saveAnswers(testId, answersRef.current);
      offset.current = r.serverNow - Date.now();
      setSaveState("saved");
      if (r.submitted) router.replace(`/bai/${testId}/ket-qua`);
    } catch {
      dirty.current = true;
      setSaveState("error");
    }
  }, [testId, router]);

  const update = (fn: (a: Answers) => Answers) => {
    setAnswers((prev) => fn(prev));
    dirty.current = true;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, 700);
  };

  // ---------- Cảnh cáo khi rời trang ----------
  const [warnings, setWarnings] = useState(props.initialWarnings);
  const [warnModal, setWarnModal] = useState<{ count: number; sec: number } | null>(
    props.initialWarnings > 0 ? { count: props.initialWarnings, sec: 0 } : null,
  );
  const hiddenAt = useRef<number | null>(null);
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        flush();
        if (hiddenAt.current == null) hiddenAt.current = Date.now();
        return;
      }
      const left = hiddenAt.current;
      hiddenAt.current = null;
      if (left == null || finished.current) return;
      const ms = Date.now() - left;
      if (ms < 2000) return;
      reportAway(testId, ms)
        .then((r) => {
          if (r.submitted) return router.replace(`/bai/${testId}/ket-qua`);
          setWarnings(r.count);
          setWarnModal({ count: r.count, sec: Math.round(ms / 1000) });
        })
        .catch(() => {});
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [flush, testId, router]);

  // Báo "còn đang làm bài" mỗi 15 giây để phát hiện việc đóng tab
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState !== "visible" || finished.current) return;
      ping(testId).then((r) => r.submitted && router.replace(`/bai/${testId}/ket-qua`)).catch(() => {});
    }, 15_000);
    return () => clearInterval(id);
  }, [testId, router]);

  // Lưu ngay khi chuyển session để không mất câu vừa chọn
  useEffect(() => {
    if (sessionIdx > 0) flush();
  }, [sessionIdx, flush]);

  // ---------- Nộp bài ----------
  const [confirming, setConfirming] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const doSubmit = useCallback(async () => {
    if (finished.current) return;
    finished.current = true;
    setSubmitting(true);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    for (let i = 0; i < 3; i++) {
      try {
        await submitExam(testId, answersRef.current);
        return true;
      } catch {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
    return false;
  }, [testId]);

  useEffect(() => {
    if (now >= deadline && !finished.current) {
      setConfirming(false);
      setTimeUp(true);
      doSubmit();
    }
  }, [now, deadline, doSubmit]);

  const onSubmitClick = async () => {
    setConfirming(false);
    const ok = await doSubmit();
    if (ok) router.replace(`/bai/${testId}/ket-qua`);
    else {
      finished.current = false;
      setSubmitting(false);
      setSaveState("error");
    }
  };

  const onSkip = async () => {
    if (!session) return;
    try {
      const r = await skipSession(testId, session.index, answersRef.current);
      dirty.current = false;
      offset.current = r.serverNow - Date.now();
      setNow(r.serverNow);
      setSkips(r.skips);
    } catch {
      setSaveState("error");
    }
  };
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [confirmHome, setConfirmHome] = useState(false);
  const goHome = async () => {
    await flush();
    router.push("/trang-chu");
  };

  // ---------- Thanh kéo chia đôi màn hình ----------
  const [leftPct, setLeftPct] = useState(55);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const saved = Number(localStorage.getItem("exam-left-pct"));
    if (saved >= 25 && saved <= 75) setLeftPct(saved);
  }, []);
  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    const el = bodyRef.current;
    if (!el) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    const move = (ev: PointerEvent) => {
      const pct = Math.min(75, Math.max(25, ((ev.clientX - rect.left) / rect.width) * 100));
      setLeftPct(pct);
      localStorage.setItem("exam-left-pct", String(Math.round(pct)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const elapsed = Math.min(now - startedAt, durationMin * 60_000);
  const remaining = deadline - now;
  const counts = countAnswered(answers);

  return (
    <div className="exam">
      {/* ---------- Đầu trang ---------- */}
      <header className="exam-head">
        <div className="exam-title">
          <button className="home-btn" onClick={() => setConfirmHome(true)}>← Trang chủ</button>
          <div>{title}</div>
        </div>
        {/* (đồng hồ) */}
        <div className={`exam-clock${remaining < 5 * 60_000 ? " warn" : ""}`}>
          <span>Thời gian đã làm bài</span>
          <b>{fmtClock(elapsed)}</b>
          <small>/ {durationMin}:00</small>
        </div>
        {session ? (
          <div className="session-box">
            <div className="session-top">
              <div>
                <div className="session-name">
                  Session {session.code}: {session.part === "all" ? "" : `${session.minutes} phút `}
                  {session.label}
                </div>
                <div className="session-next">
                  {nextSession
                    ? `Tiếp theo: ${nextSession.part === "all" ? "" : nextSession.minutes + " phút "}${nextSession.label}`
                    : "Session cuối, tất cả các phần đã mở"}
                </div>
              </div>
              {session.index < SESSIONS.length - 1 && (
                <button className="btn-skip" onClick={() => setConfirmSkip(true)}>Bỏ qua session hiện tại</button>
              )}
            </div>
            <div className="session-bar">
              <div
                className="session-fill"
                style={{ width: `${Math.max(0, Math.min(100, ((session.end - now) / Math.max(1, session.end - session.start)) * 100))}%` }}
              />
              <span>Còn {fmtClock(session.end - now)}</span>
            </div>
          </div>
        ) : (
          <div className="session-box plain">Không chia session, làm tự do trong {durationMin} phút</div>
        )}
      </header>

      {/* ---------- Thân: đề | phiếu trả lời ---------- */}
      <div className="exam-body" ref={bodyRef}>
        <section className="pane pane-left" style={{ width: `${leftPct}%` }}>
          <ExamPaper content={content} part={tab} locked={!unlocked.includes(tab)} />
        </section>
        <div className="divider" onPointerDown={startDrag} role="separator" aria-label="Kéo để chỉnh độ rộng">
          <span />
        </div>
        <section className="pane pane-right">
          <AnswerSheet answers={answers} unlocked={unlocked} update={update} />
        </section>
      </div>

      {/* ---------- Chân trang ---------- */}
      <footer className="exam-foot">
        <div className="tabs">
          {([1, 2, 3] as PartNo[]).map((p) => {
            const locked = !unlocked.includes(p);
            return (
              <button key={p} className={`tab${tab === p ? " on" : ""}${locked ? " locked" : ""}`} onClick={() => setTab(p)}>
                Phần {ROMAN[p]} {locked && <LockIcon />}
              </button>
            );
          })}
        </div>
        <div className="foot-right">
          {warnings > 0 && <span className="warn-badge" title="Số lần rời khỏi trang làm bài">Cảnh cáo: {warnings}</span>}
          <span className={`save-state ${saveState}`}>
            {saveState === "saving" ? "Đang lưu..." : saveState === "error" ? "Chưa lưu được, đang thử lại" : "Đã lưu"}
          </span>
          <button className="btn-submit" onClick={() => setConfirming(true)} disabled={submitting}>
            {submitting ? "Đang nộp..." : "Nộp bài"}
          </button>
        </div>
      </footer>

      {/* ---------- Hộp thoại ---------- */}
      {confirming && (
        <Modal>
          <h2>Nộp bài?</h2>
          <p>
            {counts.missing > 0
              ? `Bạn còn ${counts.missing} ô chưa trả lời (Phần I: ${P1_COUNT - counts.p1} câu, Phần II: ${P2_COUNT * 4 - counts.p2} ý, Phần III: ${P3_COUNT - counts.p3} câu).`
              : "Bạn đã trả lời tất cả các câu."}{" "}
            Sau khi nộp sẽ không làm lại được.
          </p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setConfirming(false)}>Làm tiếp</button>
            <button className="btn btn-primary" onClick={onSubmitClick}>Nộp bài</button>
          </div>
        </Modal>
      )}
      {confirmHome && (
        <Modal>
          <h2>Về trang chủ?</h2>
          <p>Bài làm của bạn đã được lưu. Đồng hồ vẫn tiếp tục chạy, bạn có thể vào lại bài từ trang chủ (thẻ "Đang làm") cho đến khi hết giờ.</p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setConfirmHome(false)}>Ở lại làm bài</button>
            <button className="btn btn-primary" onClick={goHome}>Về trang chủ</button>
          </div>
        </Modal>
      )}
      {confirmSkip && session && (
        <Modal>
          <h2>Bỏ qua session {session.code}?</h2>
          <p>
            {session.part !== "all" && session.kind === "review"
              ? `Phần ${ROMAN[session.part]} sẽ bị khóa và bạn không sửa được nữa. `
              : session.part !== "all" && nextSession?.part !== session.part
                ? `Phần ${ROMAN[session.part]} sẽ bị khóa. `
                : ""}
            Thời gian còn lại của session này ({fmtClock(session.end - now)}) sẽ được cộng vào session xem lại cuối cùng.
          </p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setConfirmSkip(false)}>Ở lại</button>
            <button className="btn btn-primary" onClick={() => { setConfirmSkip(false); onSkip(); }}>Bỏ qua</button>
          </div>
        </Modal>
      )}
      {warnModal && !timeUp && (
        <Modal>
          <h2 style={{ color: "var(--danger)" }}>Cảnh cáo lần {warnModal.count}</h2>
          <p>
            {warnModal.sec > 0
              ? `Bạn đã rời khỏi trang làm bài khoảng ${warnModal.sec} giây. `
              : "Bạn đã rời khỏi trang làm bài trong lúc đang làm. "}
            Việc này đã được ghi lại và giáo viên sẽ xem được. Đồng hồ vẫn chạy, hãy tiếp tục làm bài và không chuyển sang ứng dụng hoặc trang khác.
          </p>
          <div className="modal-actions">
            <button className="btn btn-primary" onClick={() => setWarnModal(null)}>Tôi đã hiểu, làm tiếp</button>
          </div>
        </Modal>
      )}
      {timeUp && (
        <Modal>
          <h2>Hết giờ</h2>
          <p>Đã hết giờ làm bài, bài làm đã được gửi trên hệ thống.</p>
          <div className="modal-actions">
            <button className="btn btn-primary" onClick={() => router.replace(`/bai/${testId}/ket-qua`)}>Xem kết quả</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ================= Đề bài =================

function ExamPaper({ content, part, locked }: { content: RenderedContent; part: PartNo; locked: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [part]);

  return (
    <div className="paper" ref={scrollRef}>
      <div className="part-bar">{PART_TITLES[part]}</div>
      {locked ? (
        <div className="locked-note">
          <LockIcon size={28} />
          <p>Phần {ROMAN[part]} đang bị khóa trong session này.</p>
        </div>
      ) : content.kind === "pdf" ? (
        <iframe className="pdf-frame" src={content.url} title="Đề thi" />
      ) : content.kind === "empty" ? (
        <p className="locked-note">Giáo viên chưa tải đề lên.</p>
      ) : (
        <ol className="questions">
          {content.parts[part].map((q, i) => (
            <li key={i} className="question">
              <div className="q-stem">
                <b>Câu {i + 1}. </b>
                <span dangerouslySetInnerHTML={{ __html: q.stem }} />
              </div>
              {q.choices && (
                <div className="q-choices">
                  {q.choices.map((c, j) => (
                    <div key={j} className="q-choice">
                      <b>{CHOICES[j]}.</b> <span dangerouslySetInnerHTML={{ __html: c }} />
                    </div>
                  ))}
                </div>
              )}
              {q.statements && (
                <div className="q-statements">
                  {q.statements.map((s, j) => (
                    <div key={j}>
                      <b>{P2_ITEMS[j]})</b> <span dangerouslySetInnerHTML={{ __html: s }} />
                    </div>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

// ================= Phiếu trả lời =================

function AnswerSheet({
  answers,
  unlocked,
  update,
}: {
  answers: Answers;
  unlocked: PartNo[];
  update: (fn: (a: Answers) => Answers) => void;
}) {
  const setP1 = (q: number, c: Choice) =>
    update((a) => {
      const p1 = { ...a.p1 };
      if (p1[q] === c) delete p1[q];
      else p1[q] = c;
      return { ...a, p1 };
    });
  const setP2 = (q: number, it: P2Item, v: boolean) =>
    update((a) => {
      const row = { ...(a.p2[q] ?? {}) };
      if (row[it] === v) delete row[it];
      else row[it] = v;
      return { ...a, p2: { ...a.p2, [q]: row } };
    });
  const setP3 = (q: number, raw: string) =>
    update((a) => {
      const p3 = { ...a.p3 };
      const v = sanitizeShortAnswer(raw);
      if (v) p3[q] = v;
      else delete p3[q];
      return { ...a, p3 };
    });

  // Gọi như hàm (không phải component) để ô nhập không bị mất focus khi gõ
  const section = (part: PartNo, children: React.ReactNode) => {
    const locked = !unlocked.includes(part);
    return (
      <div key={part} className={`sheet-section${locked ? " locked" : ""}`}>
        <h3>
          Phần {ROMAN[part]} {locked && <LockIcon />}
        </h3>
        <fieldset disabled={locked}>{children}</fieldset>
      </div>
    );
  };

  return (
    <div className="sheet">
      {section(1,
        <div className="p1-grid">
          {Array.from({ length: P1_COUNT }, (_, i) => i + 1).map((q) => (
            <div key={q} className="p1-row">
              <span className="qno">{q}</span>
              {CHOICES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`bubble${answers.p1[q] === c ? " on" : ""}`}
                  onClick={() => setP1(q, c)}
                  aria-pressed={answers.p1[q] === c}
                  aria-label={`Câu ${q} phương án ${c}`}
                >
                  {c}
                </button>
              ))}
            </div>
          ))}
        </div>,
      )}

      {section(2,
        <div className="p2-grid">
          {Array.from({ length: P2_COUNT }, (_, i) => i + 1).map((q) => (
            <div key={q} className="p2-card">
              <div className="p2-head">
                <span>Câu {q}</span>
                <span>Đúng</span>
                <span>Sai</span>
              </div>
              {P2_ITEMS.map((it) => (
                <div key={it} className="p2-row">
                  <span className="qno">{it})</span>
                  {[true, false].map((v) => (
                    <button
                      key={String(v)}
                      type="button"
                      className={`bubble${answers.p2[q]?.[it] === v ? " on" : ""}`}
                      onClick={() => setP2(q, it, v)}
                      aria-pressed={answers.p2[q]?.[it] === v}
                      aria-label={`Câu ${q} ý ${it} ${v ? "Đúng" : "Sai"}`}
                    >
                      {v ? "Đ" : "S"}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>,
      )}

      {section(3, <>
        <div className="p3-grid">
          {Array.from({ length: P3_COUNT }, (_, i) => i + 1).map((q) => (
            <label key={q} className="p3-item">
              <span>Câu {q}</span>
              <input
                type="text"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="VD: -1,5"
                value={answers.p3[q] ?? ""}
                onChange={(e) => setP3(q, e.target.value)}
              />
            </label>
          ))}
        </div>
        <p className="p3-hint">Tối đa 4 chữ số, có thể có dấu âm và dấu phẩy.</p>
      </>)}
    </div>
  );
}

function Modal({ children }: { children: React.ReactNode }) {
  return (
    <div className="modal-back">
      <div className="modal" role="dialog" aria-modal="true">{children}</div>
    </div>
  );
}

function LockIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Đã khóa" style={{ verticalAlign: "-2px" }}>
      <path
        fill="currentColor"
        d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Z"
      />
    </svg>
  );
}
