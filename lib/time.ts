// Giờ nhập ở trang giáo viên luôn hiểu là giờ Việt Nam (UTC+7)
export function localToIso(v: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v}:00+07:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function isoToLocal(iso: string | Date): string {
  const d = new Date(new Date(iso).getTime() + 7 * 3600 * 1000);
  return d.toISOString().slice(0, 16);
}

export function defaultDue(days = 7): string {
  const d = new Date(Date.now() + days * 86400_000 + 7 * 3600 * 1000);
  d.setUTCHours(23, 59, 0, 0);
  return d.toISOString().slice(0, 16);
}
