import { AppData, DirectDebit, Expense, IncomeEntry } from "./types";
import { inRange, debitOccurrences } from "./finance";

export interface StatementJobRow {
  jobId: string;
  jobName: string;
  jobIcon: string;
  hours: number;
  entries: number;
  amount: number;
}

export interface StatementCategoryRow {
  categoryId: string;
  name: string;
  icon: string;
  total: number;
}

export interface StatementDebitRow {
  debit: DirectDebit;
  date: Date;
}

export interface Statement {
  start: Date;
  end: Date;
  totalIncome: number;
  totalExpenses: number;
  totalDebits: number;
  net: number;
  incomeRows: IncomeEntry[];
  incomeByJob: StatementJobRow[];
  expenseRows: Expense[];
  expensesByCategory: StatementCategoryRow[];
  debitRows: StatementDebitRow[];
}

export function buildStatement(data: AppData, start: Date, end: Date): Statement {
  const incomeRows = data.income.filter((e) => inRange(e.date, start, end)).sort((a, b) => (a.date < b.date ? -1 : 1));
  const totalIncome = incomeRows.reduce((s, e) => s + e.amount, 0);

  const byJob = new Map<string, StatementJobRow>();
  for (const e of incomeRows) {
    const row = byJob.get(e.jobId) ?? { jobId: e.jobId, jobName: e.jobName, jobIcon: e.jobIcon, hours: 0, entries: 0, amount: 0 };
    row.hours += e.hours || 0;
    row.entries += 1;
    row.amount += e.amount;
    byJob.set(e.jobId, row);
  }
  const incomeByJob = Array.from(byJob.values()).sort((a, b) => b.amount - a.amount);

  const expenseRows = data.expenses.filter((e) => inRange(e.date, start, end)).sort((a, b) => (a.date < b.date ? -1 : 1));
  const totalExpenses = expenseRows.reduce((s, e) => s + e.amount, 0);

  const byCategory = new Map<string, StatementCategoryRow>();
  for (const e of expenseRows) {
    const cat = data.categories.find((c) => c.id === e.categoryId);
    const row = byCategory.get(e.categoryId) ?? { categoryId: e.categoryId, name: cat?.name ?? "Other", icon: cat?.icon ?? "💸", total: 0 };
    row.total += e.amount;
    byCategory.set(e.categoryId, row);
  }
  const expensesByCategory = Array.from(byCategory.values()).sort((a, b) => b.total - a.total);

  const debitRows: StatementDebitRow[] = [];
  for (const d of data.debits.filter((d) => d.active)) {
    for (const date of debitOccurrences(d, start, end)) {
      debitRows.push({ debit: d, date });
    }
  }
  debitRows.sort((a, b) => a.date.getTime() - b.date.getTime());
  const totalDebits = debitRows.reduce((s, r) => s + r.debit.amount, 0);

  return {
    start,
    end,
    totalIncome,
    totalExpenses,
    totalDebits,
    net: totalIncome - totalExpenses - totalDebits,
    incomeRows,
    incomeByJob,
    expenseRows,
    expensesByCategory,
    debitRows,
  };
}
