"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { StudentTest, TestStatus } from "@/lib/tests";
import { fmtDate, fmtDateTime, fmtScore } from "@/lib/format";

const STATUS_LABEL: Record<TestStatus, string> = {
  "chua-lam": "Chưa làm",
  "da-lam": "Đã làm",
  "chua-mo": "Chưa mở",
  "qua-han": "Quá hạn",
};

// Thứ tự mặc định: bài chưa làm lên đầu, rồi đến chưa mở, quá hạn, đã làm
const DEFAULT_RANK: Record<TestStatus, number> = { "chua-lam": 0, "chua-mo": 1, "qua-han": 2, "da-lam": 3 };

type Filters = { chuaLam: boolean; daLam: boolean; ngayGiao: boolean; toiHan: boolean };
const NONE: Filters = { chuaLam: false, daLam: false, ngayGiao: false, toiHan: false };

export default function TestList({ tests }: { tests: StudentTest[] }) {
  const [f, setF] = useState<Filters>(NONE);

  const toggle = (key: keyof Filters) =>
    setF((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      // Hai kiểu sắp xếp loại trừ nhau
      if (key === "ngayGiao" && next.ngayGiao) next.toiHan = false;
      if (key === "toiHan" && next.toiHan) next.ngayGiao = false;
      return next;
    });

  const shown = useMemo(() => {
    let list = tests;
    if (f.chuaLam || f.daLam) {
      list = list.filter(
        (t) => (f.chuaLam && t.status === "chua-lam") || (f.daLam && t.status === "da-lam"),
      );
    }
    const due = (t: StudentTest) => Date.parse(t.dueAt);
    const assigned = (t: StudentTest) => Date.parse(t.assignedAt);
    return [...list].sort((a, b) => {
      if (f.ngayGiao) return assigned(b) - assigned(a);
      if (f.toiHan) return due(a) - due(b);
      return DEFAULT_RANK[a.status] - DEFAULT_RANK[b.status] || due(a) - due(b);
    });
  }, [tests, f]);

  const anyOn = Object.values(f).some(Boolean);
  const Chip = ({ k, label }: { k: keyof Filters; label: string }) => (
    <label className={`chip${f[k] ? " on" : ""}`}>
      <input type="checkbox" checked={f[k]} onChange={() => toggle(k)} />
      {label}
    </label>
  );

  return (
    <>
      <div className="filters">
        <span className="label">Lọc và sắp xếp:</span>
        <Chip k="chuaLam" label="Bài chưa làm" />
        <Chip k="ngayGiao" label="Xếp theo ngày giao" />
        <Chip k="toiHan" label="Xếp theo tới hạn" />
        <Chip k="daLam" label="Bài đã làm" />
        {anyOn && (
          <button className="btn-link reset" onClick={() => setF(NONE)}>Về mặc định</button>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="empty">Không có bài kiểm tra nào.</p>
      ) : (
        <div className="grid">
          {shown.map((t) => (
            <TestCard key={t.id} t={t} />
          ))}
        </div>
      )}
    </>
  );
}

function TestCard({ t }: { t: StudentTest }) {
  const body = (
    <>
      <h3>{t.title}</h3>
      <div className="meta">
        <span>Ngày giao</span><b>{fmtDate(t.assignedAt)}</b>
        <span>Hạn</span><b>{fmtDateTime(t.dueAt)}</b>
        {t.status === "chua-mo" && (<><span>Mở lúc</span><b>{fmtDateTime(t.openAt)}</b></>)}
      </div>
      {t.status === "da-lam" && t.score != null && t.submittedAt && (
        <div className="result-line">
          Điểm <b>{fmtScore(t.score)}</b> · hoàn thành {fmtDate(t.submittedAt)}
        </div>
      )}
      <span className={`badge ${t.status}`}>{t.inProgress ? "Đang làm" : STATUS_LABEL[t.status]}</span>
    </>
  );

  if (t.inProgress) return <Link href={`/bai/${t.id}/lam-bai`} className={`test-card ${t.status}`}>{body}</Link>;
  if (t.status === "chua-lam") return <Link href={`/bai/${t.id}/huong-dan`} className={`test-card ${t.status}`}>{body}</Link>;
  if (t.status === "da-lam") return <Link href={`/bai/${t.id}/ket-qua`} className={`test-card ${t.status}`}>{body}</Link>;
  return (
    <div className={`test-card ${t.status}`} title={t.status === "qua-han" ? "Bài đã quá hạn. Liên hệ giáo viên để được mở lại." : "Bài chưa đến giờ mở."}>
      {body}
    </div>
  );
}
