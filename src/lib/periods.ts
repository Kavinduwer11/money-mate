export type PeriodPreset = "fortnight" | "month" | "custom";

const FORTNIGHT_ANCHOR = new Date(2024, 0, 1); // a fixed Monday, so fortnights are stable and navigable

function startOfDay(d: Date): Date {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

export function fortnightPeriod(offset = 0): { start: Date; end: Date } {
  const anchor = startOfDay(FORTNIGHT_ANCHOR);
  const daysSinceAnchor = Math.floor((startOfDay(new Date()).getTime() - anchor.getTime()) / 86400000);
  const currentIndex = Math.floor(daysSinceAnchor / 14);
  const index = currentIndex + offset;
  const start = new Date(anchor.getTime() + index * 14 * 86400000);
  const end = new Date(start.getTime() + 13 * 86400000);
  return { start, end };
}

export function monthPeriod(offset = 0): { start: Date; end: Date } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
  return { start, end };
}

export function periodLabel(start: Date, end: Date): string {
  const s = start.toLocaleDateString("en-AU", { day: "numeric", month: "short" });
  const e = end.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
  return `${s} – ${e}`;
}
