"use client";

import { useActionState, useState, useTransition } from "react";
import type { TeacherFormState } from "./actions";

type Props = {
  action: (prev: TeacherFormState, form: FormData) => Promise<TeacherFormState>;
  mode: "create" | "edit";
  initial: { title: string; openAt: string; dueAt: string; sessionMode: boolean; reveal?: "now" | "after_due"; key?: { p1: string; p2: string; p3: string } };
};

export default function TestForm({ action, mode, initial }: Props) {
  const [state, formAction, actionPending] = useActionState<TeacherFormState, FormData>(action, {});
  const [transPending, startTransition] = useTransition();
  const pending = actionPending || transPending;
  const [format, setFormat] = useState<"latex" | "pdf">("latex");

  return (
    <form
      className="tform"
      // Gửi bằng onSubmit (không dùng action=) để React không xóa các ô đã nhập khi có lỗi
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      {state.ok && <div className="alert alert-success">Đã lưu thay đổi.</div>}
      {state.errors && state.errors.length > 0 && (
        <div className="alert alert-error" role="alert">
          <b>Chưa lưu được, cần sửa:</b>
          <ul style={{ margin: "6px 0 0", paddingLeft: 20 }}>{state.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </div>
      )}
      <div className="field">
        <label htmlFor="title">Tên bài kiểm tra</label>
        <input id="title" name="title" defaultValue={initial.title} placeholder="VD: Đề thi thử số 4" required />
      </div>
      <div className="row2">
        <div className="field">
          <label htmlFor="openAt">Mở bài lúc (giờ Việt Nam)</label>
          <input id="openAt" name="openAt" type="datetime-local" defaultValue={initial.openAt} required />
        </div>
        <div className="field">
          <label htmlFor="dueAt">Hạn nộp (giờ Việt Nam)</label>
          <input id="dueAt" name="dueAt" type="datetime-local" defaultValue={initial.dueAt} required />
        </div>
      </div>
      <div className="field">
        <label>Hình thức làm bài</label>
        <label className="radio"><input type="radio" name="sessionMode" value="0" defaultChecked={!initial.sessionMode} /> Không session (làm tự do, không khóa phần)</label>
        <label className="radio"><input type="radio" name="sessionMode" value="1" defaultChecked={initial.sessionMode} /> Có session (khóa từng phần theo thời gian)</label>
        <div className="hint">Thời gian làm bài cố định 90 phút, mỗi học sinh làm 1 lần.</div>
      </div>

      <div className="field">
        <label>Học sinh được xem đáp án đúng khi nào</label>
        <label className="radio"><input type="radio" name="reveal" value="after_due" defaultChecked={initial.reveal !== "now"} /> Sau hạn nộp (khuyên dùng, tránh học sinh nộp sớm rồi chuyền đáp án)</label>
        <label className="radio"><input type="radio" name="reveal" value="now" defaultChecked={initial.reveal === "now"} /> Ngay sau khi nộp bài</label>
        <div className="hint">Học sinh luôn xem được từng câu mình làm đúng hay sai. Giáo viên luôn xem được đầy đủ.</div>
      </div>

      {mode === "create" && (
        <>
          <div className="field">
            <label>Đề bài</label>
            <label className="radio"><input type="radio" name="format" value="latex" checked={format === "latex"} onChange={() => setFormat("latex")} /> LaTeX (khuyên dùng: tách được từng phần, khóa phần theo session)</label>
            <label className="radio"><input type="radio" name="format" value="pdf" checked={format === "pdf"} onChange={() => setFormat("pdf")} /> File PDF (tối đa 3 MB, hiện cả đề, không tách phần)</label>
          </div>
          {format === "latex" ? (
            <div className="field">
              <label htmlFor="texFile">Tải file .tex</label>
              <input id="texFile" name="texFile" type="file" accept=".tex,.txt,text/plain" />
              <label htmlFor="texText" style={{ marginTop: 10 }}>hoặc dán nội dung LaTeX vào đây</label>
              <textarea id="texText" name="texText" rows={10} placeholder={"\\phan{1}\n\\cau Nghiệm của phương trình $\\log_2(x-1)=1$ là\n\\A $x=5$ \\B $x=3$ \\C $x=2$ \\D $x=4$\n..."} />
              <label htmlFor="images" style={{ marginTop: 10 }}>Ảnh minh họa (nếu đề có lệnh \\hinh{"{tên-ảnh.png}"})</label>
              <input id="images" name="images" type="file" accept="image/png,image/jpeg,image/webp" multiple />
              <div className="hint">Tên file ảnh phải trùng với tên trong \\hinh{"{...}"}. Mỗi ảnh tối đa 1 MB, tổng tối đa 3 MB. Cách soạn đề: xem docs/DE-LATEX.md trong repo.</div>
            </div>
          ) : (
            <div className="field">
              <label htmlFor="pdf">Tải file PDF</label>
              <input id="pdf" name="pdf" type="file" accept="application/pdf" />
            </div>
          )}
        </>
      )}
      <>
      <h3 style={{ margin: "20px 0 8px" }}>Đáp án{mode === "edit" ? " (sửa đáp án sẽ chấm lại các bài đã nộp)" : ""}</h3>
      <div className="field">
        <label htmlFor="key1">Phần I (12 đáp án)</label>
        <input id="key1" name="key1" defaultValue={initial.key?.p1} placeholder="B B C C B B A C D A C A" autoComplete="off" />
      </div>
      <div className="field">
        <label htmlFor="key2">Phần II (4 dòng, mỗi dòng 4 ý a b c d, Đ là đúng, S là sai)</label>
        <textarea id="key2" name="key2" rows={4} defaultValue={initial.key?.p2} placeholder={"ĐSĐĐ\nĐĐSS\nĐSĐĐ\nĐĐSĐ"} autoComplete="off" />
      </div>
      <div className="field">
        <label htmlFor="key3">Phần III (6 đáp án số, cách nhau bằng dấu cách)</label>
        <input id="key3" name="key3" defaultValue={initial.key?.p3} placeholder="1 12 2 0,04 -3 3,6" autoComplete="off" />
      </div>
      </>
      <button className="btn btn-primary" disabled={pending} style={{ width: "auto" }}>
        {pending ? "Đang lưu..." : mode === "create" ? "Tạo bài và giao cho học sinh" : "Lưu thay đổi"}
      </button>
    </form>
  );
}
