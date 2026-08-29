export type IncomeSource = "auspost" | "ubereats";

export interface IncomeEntry {
  id: string;
  date: string; // ISO yyyy-mm-dd
  source: IncomeSource;
  hours?: number; // auspost only
  amount: number;
  note?: string;
}

export type DebitFrequency = "weekly" | "fortnightly" | "monthly" | "yearly";

export interface DirectDebit {
  id: string;
  name: string;
  amount: number;
  frequency: DebitFrequency;
  nextDate: string; // ISO
  category: string;
  active: boolean;
}

export interface BudgetCategory {
  id: string;
  name: string;
  icon: string;
  monthlyLimit: number;
  color: string;
}

export interface Expense {
  id: string;
  date: string; // ISO
  categoryId: string;
  amount: number;
  note?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  emoji: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // ISO
  createdDate: string; // ISO
  color: string;
}

export interface Settings {
  auspostRate: number;
  ubereatsAvgWeekday: number;
  ubereatsAvgWeekend: number;
  theme: "system" | "light" | "dark";
  currency: string;
}

export interface AppData {
  version: number;
  income: IncomeEntry[];
  debits: DirectDebit[];
  categories: BudgetCategory[];
  expenses: Expense[];
  goals: SavingsGoal[];
  settings: Settings;
}
