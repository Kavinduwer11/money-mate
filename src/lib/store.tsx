"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AppData, BudgetCategory, DirectDebit, Expense, IncomeEntry, Job, SavingsGoal, Settings } from "./types";
import { STORAGE_KEY, defaultData, makeId, migrate } from "./defaults";

interface Store {
  data: AppData;
  ready: boolean;
  addJob: (j: Omit<Job, "id">) => void;
  updateJob: (id: string, patch: Partial<Job>) => void;
  removeJob: (id: string) => void;
  addIncome: (e: Omit<IncomeEntry, "id">) => void;
  removeIncome: (id: string) => void;
  addDebit: (d: Omit<DirectDebit, "id">) => void;
  updateDebit: (id: string, patch: Partial<DirectDebit>) => void;
  removeDebit: (id: string) => void;
  addCategory: (c: Omit<BudgetCategory, "id">) => void;
  removeCategory: (id: string) => void;
  addExpense: (e: Omit<Expense, "id">) => void;
  removeExpense: (id: string) => void;
  addGoal: (g: Omit<SavingsGoal, "id" | "createdDate">) => void;
  updateGoal: (id: string, patch: Partial<SavingsGoal>) => void;
  removeGoal: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  replaceAll: (d: AppData) => void;
  resetAll: () => void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(defaultData());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Hydrate from localStorage after mount only: it's unavailable during SSR
    // and reading it during render would desync from the server-rendered markup.
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setData(migrate(parsed));
      }
    } catch {
      // ignore corrupt data, start fresh
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data, ready]);

  const addJob = useCallback((j: Omit<Job, "id">) => {
    setData((d) => ({ ...d, jobs: [...d.jobs, { ...j, id: makeId() }] }));
  }, []);
  const updateJob = useCallback((id: string, patch: Partial<Job>) => {
    setData((d) => ({ ...d, jobs: d.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)) }));
  }, []);
  const removeJob = useCallback((id: string) => {
    setData((d) => ({ ...d, jobs: d.jobs.filter((j) => j.id !== id) }));
  }, []);

  const addIncome = useCallback((e: Omit<IncomeEntry, "id">) => {
    setData((d) => ({ ...d, income: [{ ...e, id: makeId() }, ...d.income] }));
  }, []);
  const removeIncome = useCallback((id: string) => {
    setData((d) => ({ ...d, income: d.income.filter((i) => i.id !== id) }));
  }, []);

  const addDebit = useCallback((e: Omit<DirectDebit, "id">) => {
    setData((d) => ({ ...d, debits: [{ ...e, id: makeId() }, ...d.debits] }));
  }, []);
  const updateDebit = useCallback((id: string, patch: Partial<DirectDebit>) => {
    setData((d) => ({ ...d, debits: d.debits.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  }, []);
  const removeDebit = useCallback((id: string) => {
    setData((d) => ({ ...d, debits: d.debits.filter((i) => i.id !== id) }));
  }, []);

  const addCategory = useCallback((c: Omit<BudgetCategory, "id">) => {
    setData((d) => ({ ...d, categories: [...d.categories, { ...c, id: makeId() }] }));
  }, []);
  const removeCategory = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      categories: d.categories.filter((c) => c.id !== id),
      expenses: d.expenses.filter((e) => e.categoryId !== id),
    }));
  }, []);

  const addExpense = useCallback((e: Omit<Expense, "id">) => {
    setData((d) => ({ ...d, expenses: [{ ...e, id: makeId() }, ...d.expenses] }));
  }, []);
  const removeExpense = useCallback((id: string) => {
    setData((d) => ({ ...d, expenses: d.expenses.filter((i) => i.id !== id) }));
  }, []);

  const addGoal = useCallback((g: Omit<SavingsGoal, "id" | "createdDate">) => {
    setData((d) => ({
      ...d,
      goals: [...d.goals, { ...g, id: makeId(), createdDate: new Date().toISOString().slice(0, 10) }],
    }));
  }, []);
  const updateGoal = useCallback((id: string, patch: Partial<SavingsGoal>) => {
    setData((d) => ({ ...d, goals: d.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) }));
  }, []);
  const removeGoal = useCallback((id: string) => {
    setData((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) }));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }, []);

  const replaceAll = useCallback((newData: AppData) => setData(migrate(newData)), []);
  const resetAll = useCallback(() => setData(defaultData()), []);

  return (
    <StoreContext.Provider
      value={{
        data,
        ready,
        addJob,
        updateJob,
        removeJob,
        addIncome,
        removeIncome,
        addDebit,
        updateDebit,
        removeDebit,
        addCategory,
        removeCategory,
        addExpense,
        removeExpense,
        addGoal,
        updateGoal,
        removeGoal,
        updateSettings,
        replaceAll,
        resetAll,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
