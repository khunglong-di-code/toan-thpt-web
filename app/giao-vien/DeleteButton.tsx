"use client";

export default function DeleteButton({ action, title }: { action: () => Promise<void>; title: string }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(`Xóa bài "${title}"? Toàn bộ bài làm của học sinh trong bài này cũng bị xóa và không khôi phục được.`)) e.preventDefault();
      }}
    >
      <button className="btn btn-danger">Xóa bài này</button>
    </form>
  );
}
