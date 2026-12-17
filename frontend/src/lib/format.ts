// Format angka & tanggal Indonesia. Semua tanggal disimpan UTC oleh backend dan
// ditampilkan dalam WITA (Asia/Makassar, UTC+8) sesuai zona Sabu Raijua.

const WITA = "Asia/Makassar";

function toDate(iso: string): Date | null {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function fmtDateTime(iso: string): string {
  const d = toDate(iso);
  if (!d) return "-";
  const datePart = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: WITA,
  }).format(d);
  const timePart = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: WITA,
  })
    .format(d)
    .replace(".", ":");
  return `${datePart}, ${timePart} WITA`;
}

export function fmtDate(iso: string): string {
  const d = toDate(iso);
  if (!d) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: WITA,
  }).format(d);
}

export function fmtTime(iso: string): string {
  const d = toDate(iso);
  if (!d) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: WITA,
  })
    .format(d)
    .replace(".", ":");
}

export function fmtNum(n: number): string {
  return new Intl.NumberFormat("id-ID").format(n);
}

export function fmtPhone(wa: string): string {
  if (!wa) return "-";
  const digits = wa.replace(/\D/g, "");
  if (digits.startsWith("62")) return `+${digits.slice(0, 2)} ${digits.slice(2)}`;
  return `+${digits}`;
}

export function shortChartDate(d: string): string {
  const parsed = toDate(`${d}T00:00:00Z`);
  if (!parsed) return d;
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", timeZone: "UTC" }).format(parsed);
}

export function timeAgo(iso: string): string {
  const d = toDate(iso);
  if (!d) return "-";
  const diffMs = Date.now() - d.getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "baru saja";
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.round(hours / 24);
  return `${days} hari lalu`;
}
