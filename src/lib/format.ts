const nf = new Intl.NumberFormat("en-US");

export function fmtNum(n: number): string {
  return nf.format(Math.round(n));
}

export function fmtDuration(ms: number): string {
  if (!isFinite(ms) || ms < 0) return "–";
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 1) return `${Math.max(1, Math.round(ms / 1000))} sec`;
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtMonth(key: string): string {
  const [y, m] = key.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

export function fmtHour(h: number): string {
  const ampm = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr} ${ampm}`;
}

export function localDateKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function monthKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function dayRangeLabel(first: number, last: number): string {
  const days = Math.max(1, Math.round((last - first) / 86400000) + 1);
  return days === 1 ? "in the last day" : `in the last ${days} days`;
}

/** "Riya Sharma" -> "R•••", "@riya.s" -> "@r•••••" */
export function maskName(name: string): string {
  if (!name) return name;
  if (name.startsWith("@")) return "@" + (Array.from(name)[1] ?? "") + "•".repeat(Math.max(3, Math.min(6, name.length - 2)));
  const first = Array.from(name.trim())[0] ?? "?";
  return first.toUpperCase() + "•••";
}

export function initials(name: string): string {
  const parts = name.replace(/^@/, "").split(/[\s._]+/).filter(Boolean);
  const a = Array.from(parts[0] ?? "?")[0] ?? "?";
  const b = parts.length > 1 ? Array.from(parts[1])[0] ?? "" : "";
  return (a + b).toUpperCase();
}
