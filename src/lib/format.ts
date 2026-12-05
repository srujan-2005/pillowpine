export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

/** Integer paise → "₹38,900" (or "₹499.50" when there are paise). */
export function formatPaise(paise: number): string {
  const rupees = paise / 100;
  return Number.isInteger(rupees)
    ? formatINR(rupees)
    : `₹${rupees.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** "+₹2,000", "−₹3,000", or "" for zero. */
export function formatDelta(delta: number): string {
  if (delta === 0) return "";
  return `${delta > 0 ? "+" : "−"}${formatINR(Math.abs(delta))}`;
}

// Dates are stored as ISO strings and only ever formatted through Intl (en-IN).
const DATE = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const TIME = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** ISO date-time → "5 Dec 2026" in the visitor's time zone. Browser-rendered pages only. */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return DATE.format(d);
}

/** ISO date-time → "5 Dec 2026, 13:02" in the visitor's time zone. Browser-rendered pages only. */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${DATE.format(d)}, ${TIME.format(d)}`;
}
