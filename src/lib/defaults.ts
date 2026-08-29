import { AppData } from "./types";

export const STORAGE_KEY = "money-mate-data-v1";
export const CURRENT_VERSION = 2;

export function makeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function defaultData(): AppData {
  return {
    version: CURRENT_VERSION,
    jobs: [
      { id: makeId(), name: "AusPost", icon: "📮", color: "#007AFF", payType: "hourly", hourlyRate: 32.5, active: true },
      { id: makeId(), name: "Uber Eats", icon: "🛵", color: "#34C759", payType: "variable", active: true },
    ],
    income: [],
    debits: [],
    categories: [
      { id: makeId(), name: "Food", icon: "🍔", monthlyLimit: 400, color: "#FF9500" },
      { id: makeId(), name: "Entertainment", icon: "🎬", monthlyLimit: 150, color: "#AF52DE" },
      { id: makeId(), name: "Transport", icon: "🚗", monthlyLimit: 120, color: "#007AFF" },
      { id: makeId(), name: "Shopping", icon: "🛍️", monthlyLimit: 150, color: "#FF2D55" },
    ],
    expenses: [],
    goals: [],
    settings: {
      theme: "system",
      currency: "AUD",
    },
  };
}

// Migrates data saved by v1 of the app (hardcoded auspost/ubereats "source"
// field on income entries, no jobs list) into the current v2 shape.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function migrate(raw: any): AppData {
  if (raw && raw.version === CURRENT_VERSION && Array.isArray(raw.jobs)) {
    return raw as AppData;
  }

  const base = defaultData();
  if (!raw) return base;

  const auspostJob = base.jobs.find((j) => j.name === "AusPost")!;
  const uberJob = base.jobs.find((j) => j.name === "Uber Eats")!;
  if (typeof raw.settings?.auspostRate === "number") {
    auspostJob.hourlyRate = raw.settings.auspostRate;
  }

  const migratedIncome = Array.isArray(raw.income)
    ? raw.income.map((e: { id: string; date: string; source?: string; hours?: number; amount: number; note?: string }) => {
        const job = e.source === "ubereats" ? uberJob : auspostJob;
        return {
          id: e.id,
          date: e.date,
          jobId: job.id,
          jobName: job.name,
          jobIcon: job.icon,
          hours: e.hours,
          amount: e.amount,
          note: e.note,
        };
      })
    : [];

  const { theme, currency } = raw.settings ?? {};

  return {
    ...base,
    income: migratedIncome,
    debits: Array.isArray(raw.debits) ? raw.debits : base.debits,
    categories: Array.isArray(raw.categories) && raw.categories.length ? raw.categories : base.categories,
    expenses: Array.isArray(raw.expenses) ? raw.expenses : base.expenses,
    goals: Array.isArray(raw.goals) ? raw.goals : base.goals,
    settings: { ...base.settings, ...(theme ? { theme } : {}), ...(currency ? { currency } : {}) },
  };
}
