import { AppData, DirectDebit } from "./types";

export function fmt(amount: number, currency = "AUD"): string {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function startOfDay(d: Date): Date {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

export function startOfWeek(d = new Date()): Date {
  const date = new Date(d);
  const day = date.getDay(); // 0 sun .. 6 sat
  const diff = (day === 0 ? -6 : 1) - day; // move to Monday
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function startOfMonth(d = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function endOfMonth(d = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

export function daysBetween(a: Date, b: Date): number {
  const ms = 1000 * 60 * 60 * 24;
  return Math.ceil((b.setHours(0, 0, 0, 0) - a.setHours(0, 0, 0, 0)) / ms);
}

export function inRange(iso: string, start: Date, end: Date): boolean {
  const t = new Date(iso + "T00:00:00").getTime();
  return t >= start.getTime() && t <= end.getTime();
}

export function sumIncome(data: AppData, start: Date, end: Date, jobId?: string): number {
  return data.income
    .filter((e) => inRange(e.date, start, end) && (!jobId || e.jobId === jobId))
    .reduce((s, e) => s + e.amount, 0);
}

export function sumExpenses(data: AppData, start: Date, end: Date, categoryId?: string): number {
  return data.expenses
    .filter((e) => inRange(e.date, start, end) && (!categoryId || e.categoryId === categoryId))
    .reduce((s, e) => s + e.amount, 0);
}

// Normalize any debit frequency to an equivalent monthly amount
export function monthlyEquivalent(debit: DirectDebit): number {
  switch (debit.frequency) {
    case "weekly":
      return debit.amount * 4.345;
    case "fortnightly":
      return debit.amount * 2.1725;
    case "monthly":
      return debit.amount;
    case "yearly":
      return debit.amount / 12;
  }
}

export function totalMonthlyDebits(debits: DirectDebit[]): number {
  return debits.filter((d) => d.active).reduce((s, d) => s + monthlyEquivalent(d), 0);
}

// Roll a debit's nextDate forward until it's today or later, return the date (not persisted here)
export function nextOccurrence(debit: DirectDebit): Date {
  let d = new Date(debit.nextDate + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const stepDays = debit.frequency === "weekly" ? 7 : debit.frequency === "fortnightly" ? 14 : null;
  if (stepDays) {
    while (d.getTime() < now.getTime()) {
      d = new Date(d.getTime() + stepDays * 86400000);
    }
  } else if (debit.frequency === "monthly") {
    while (d.getTime() < now.getTime()) {
      d = new Date(d.getFullYear(), d.getMonth() + 1, d.getDate());
    }
  } else if (debit.frequency === "yearly") {
    while (d.getTime() < now.getTime()) {
      d = new Date(d.getFullYear() + 1, d.getMonth(), d.getDate());
    }
  }
  return d;
}

// All occurrences of a recurring debit that fall within [start, end], in either direction from its anchor date.
export function debitOccurrences(debit: DirectDebit, start: Date, end: Date): Date[] {
  const anchor = new Date(debit.nextDate + "T00:00:00");
  const s = startOfDay(new Date(start)).getTime();
  const e = startOfDay(new Date(end)).getTime();
  const results: Date[] = [];

  if (debit.frequency === "weekly" || debit.frequency === "fortnightly") {
    const stepMs = (debit.frequency === "weekly" ? 7 : 14) * 86400000;
    const startK = Math.ceil((s - anchor.getTime()) / stepMs);
    const endK = Math.floor((e - anchor.getTime()) / stepMs);
    for (let k = startK; k <= endK; k++) {
      results.push(new Date(anchor.getTime() + k * stepMs));
    }
    return results;
  }

  const step = (d: Date, dir: 1 | -1) =>
    debit.frequency === "monthly"
      ? new Date(d.getFullYear(), d.getMonth() + dir, d.getDate())
      : new Date(d.getFullYear() + dir, d.getMonth(), d.getDate());

  let d = new Date(anchor);
  let guard = 0;
  while (d.getTime() > s && guard++ < 1000) d = step(d, -1);
  while (d.getTime() < s && guard++ < 1000) d = step(d, 1);
  guard = 0;
  while (d.getTime() <= e && guard++ < 1000) {
    results.push(new Date(d));
    d = step(d, 1);
  }
  return results;
}

export function upcomingDebits(debits: DirectDebit[], limit = 5) {
  return debits
    .filter((d) => d.active)
    .map((d) => ({ debit: d, date: nextOccurrence(d) }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, limit);
}

export function weeksRemaining(targetDate: string): number {
  const now = new Date();
  const target = new Date(targetDate + "T00:00:00");
  const ms = target.getTime() - now.getTime();
  return Math.max(1, Math.ceil(ms / (1000 * 60 * 60 * 24 * 7)));
}

export function requiredWeeklySaving(target: number, current: number, targetDate: string): number {
  const remaining = Math.max(0, target - current);
  return remaining / weeksRemaining(targetDate);
}

export function isWeekday(iso: string): boolean {
  const d = new Date(iso + "T00:00:00").getDay();
  return d >= 1 && d <= 4; // Mon-Thu per user's Auspost schedule
}
