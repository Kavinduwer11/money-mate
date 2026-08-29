"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/PageHeader";
import { Widget, WidgetTitle } from "@/components/Widget";
import { ProgressBar } from "@/components/ProgressBar";
import { Sheet, Field, inputClass, inputStyle, SubmitButton } from "@/components/Sheet";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { fmt, startOfMonth, endOfMonth, sumExpenses, todayISO } from "@/lib/finance";

const EMOJI_CHOICES = ["🍔", "🎬", "🚗", "🛍️", "💊", "🏠", "📱", "✈️", "☕", "🎮", "💇", "🐶"];
const COLOR_CHOICES = ["#FF9500", "#AF52DE", "#007AFF", "#FF2D55", "#34C759", "#5AC8FA", "#FFCC00"];

export default function BudgetPage() {
  const { data, ready, addCategory, removeCategory, addExpense, removeExpense } = useStore();
  const [catOpen, setCatOpen] = useState(false);
  const [expenseFor, setExpenseFor] = useState<string | null>(null);

  const mStart = startOfMonth();
  const mEnd = endOfMonth();

  const rows = useMemo(
    () => data.categories.map((c) => ({ cat: c, spent: sumExpenses(data, mStart, mEnd, c.id) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]
  );

  const totalLimit = data.categories.reduce((s, c) => s + c.monthlyLimit, 0);
  const totalSpent = rows.reduce((s, r) => s + r.spent, 0);

  const recentExpenses = useMemo(
    () => [...data.expenses].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 15),
    [data.expenses]
  );

  if (!ready) return null;

  return (
    <div>
      <PageHeader title="Budget" subtitle="Spending by category" />

      <div className="px-4 mb-4">
        <Widget span="large">
          <WidgetTitle>Spent this month</WidgetTitle>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[30px] font-bold">{fmt(totalSpent)}</span>
            <span className="text-[15px]" style={{ color: "var(--muted)" }}>
              / {fmt(totalLimit)}
            </span>
          </div>
          <div className="mt-2">
            <ProgressBar value={(totalSpent / (totalLimit || 1)) * 100} />
          </div>
        </Widget>
      </div>

      <div className="px-4 space-y-2.5 mb-5">
        {rows.map(({ cat, spent }) => (
          <div key={cat.id} className="rounded-[16px] border p-3.5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-[14px] font-medium">
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[13px]" style={{ color: "var(--muted)" }}>
                  {fmt(spent)} / {fmt(cat.monthlyLimit)}
                </span>
                <button onClick={() => setExpenseFor(cat.id)} style={{ color: "var(--accent)" }}>
                  <PlusIcon className="w-4 h-4" />
                </button>
                <button onClick={() => removeCategory(cat.id)} style={{ color: "var(--muted)" }}>
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
            <ProgressBar value={(spent / cat.monthlyLimit) * 100} color={cat.color} />
          </div>
        ))}

        <button
          onClick={() => setCatOpen(true)}
          className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-[14px] text-[14px] font-semibold border"
          style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
        >
          <PlusIcon className="w-4 h-4" /> Add category
        </button>
      </div>

      <div className="px-4">
        <h3 className="text-[13px] font-semibold uppercase mb-2" style={{ color: "var(--muted)" }}>
          Recent expenses
        </h3>
        {recentExpenses.length === 0 && (
          <div className="text-[14px] py-6 text-center" style={{ color: "var(--muted)" }}>
            No expenses logged yet.
          </div>
        )}
        <div className="rounded-[16px] border overflow-hidden" style={{ borderColor: "var(--border)" }}>
          {recentExpenses.map((e, i) => {
            const cat = data.categories.find((c) => c.id === e.categoryId);
            return (
              <div
                key={e.id}
                className="flex items-center justify-between px-3.5 py-3"
                style={{ background: "var(--surface)", borderTop: i > 0 ? "1px solid var(--border)" : undefined }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[16px]">{cat?.icon ?? "💸"}</span>
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium truncate">{e.note || cat?.name || "Expense"}</div>
                    <div className="text-[12px]" style={{ color: "var(--muted)" }}>
                      {new Date(e.date + "T00:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "short" })}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-[15px] font-semibold">{fmt(e.amount)}</span>
                  <button onClick={() => removeExpense(e.id)} style={{ color: "var(--muted)" }}>
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Sheet open={catOpen} onClose={() => setCatOpen(false)} title="New category">
        <CategoryForm
          onSubmit={(c) => {
            addCategory(c);
            setCatOpen(false);
          }}
        />
      </Sheet>

      <Sheet open={!!expenseFor} onClose={() => setExpenseFor(null)} title="Add expense">
        <ExpenseForm
          categoryId={expenseFor}
          onSubmit={(e) => {
            addExpense(e);
            setExpenseFor(null);
          }}
        />
      </Sheet>

      <div className="h-6" />
    </div>
  );
}

function CategoryForm({ onSubmit }: { onSubmit: (c: { name: string; icon: string; monthlyLimit: number; color: string }) => void }) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(EMOJI_CHOICES[0]);
  const [limit, setLimit] = useState("100");
  const [color, setColor] = useState(COLOR_CHOICES[0]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({ name, icon, monthlyLimit: parseFloat(limit) || 0, color });
  }

  return (
    <form onSubmit={submit}>
      <Field label="Name">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Groceries" className={inputClass} style={inputStyle} required />
      </Field>
      <Field label="Icon">
        <div className="flex flex-wrap gap-2">
          {EMOJI_CHOICES.map((em) => (
            <button
              type="button"
              key={em}
              onClick={() => setIcon(em)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[16px] border-2"
              style={{ borderColor: icon === em ? "var(--accent)" : "transparent", background: "var(--surface-2)" }}
            >
              {em}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Color">
        <div className="flex flex-wrap gap-2">
          {COLOR_CHOICES.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setColor(c)}
              className="w-8 h-8 rounded-full border-2"
              style={{ background: c, borderColor: color === c ? "var(--foreground)" : "transparent" }}
            />
          ))}
        </div>
      </Field>
      <Field label="Monthly limit">
        <input type="number" step="1" min="0" value={limit} onChange={(e) => setLimit(e.target.value)} className={inputClass} style={inputStyle} required />
      </Field>
      <SubmitButton>Add category</SubmitButton>
    </form>
  );
}

function ExpenseForm({
  categoryId,
  onSubmit,
}: {
  categoryId: string | null;
  onSubmit: (e: { date: string; categoryId: string; amount: number; note?: string }) => void;
}) {
  const [date, setDate] = useState(todayISO());
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!categoryId) return;
    onSubmit({ date, categoryId, amount: parseFloat(amount) || 0, note: note || undefined });
    setAmount("");
    setNote("");
  }

  return (
    <form onSubmit={submit}>
      <Field label="Date">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} style={inputStyle} required />
      </Field>
      <Field label="Amount">
        <input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className={inputClass} style={inputStyle} required />
      </Field>
      <Field label="Note (optional)">
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Coffee with friends" className={inputClass} style={inputStyle} />
      </Field>
      <SubmitButton>Add expense</SubmitButton>
    </form>
  );
}
