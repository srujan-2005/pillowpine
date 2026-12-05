export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

/** "+₹2,000", "−₹3,000", or "" for zero. */
export function formatDelta(delta: number): string {
  if (delta === 0) return "";
  return `${delta > 0 ? "+" : "−"}${formatINR(Math.abs(delta))}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** ISO date-time → "5 Dec 2026" in the visitor's time zone. Browser-rendered pages only. */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getDate()} ${MONTHS[d.getMonth()] ?? ""} ${d.getFullYear()}`;
}
