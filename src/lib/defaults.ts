import { AppData } from "./types";

export const STORAGE_KEY = "money-mate-data-v1";

export function makeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function defaultData(): AppData {
  return {
    version: 1,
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
      auspostRate: 32.5,
      ubereatsAvgWeekday: 25,
      ubereatsAvgWeekend: 55,
      theme: "system",
      currency: "AUD",
    },
  };
}
