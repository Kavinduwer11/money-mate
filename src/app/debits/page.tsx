"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/PageHeader";
import { Widget, WidgetTitle } from "@/components/Widget";
import { Sheet, Field, inputClass, inputStyle, SubmitButton } from "@/components/Sheet";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { fmt, monthlyEquivalent, nextOccurrence, todayISO } from "@/lib/finance";
import { DebitFrequency } from "@/lib/types";

const FREQ_LABEL: Record<DebitFrequency, string> = {
  weekly: "Weekly",
  fortnightly: "Fortnightly",
  monthly: "Monthly",
  yearly: "Yearly",
};

export default function DebitsPage() {
  const { data, ready, addDebit, updateDebit, removeDebit } = useStore();
  const [open, setOpen] = useState(false);

  const sorted = useMemo(
    () =>
      [...data.debits].sort((a, b) => nextOccurrence(a).getTime() - nextOccurrence(b).getTime()),
    [data.debits]
  );

  const monthlyTotal = useMemo(
    () => data.debits.filter((d) => d.active).reduce((s, d) => s + monthlyEquivalent(d), 0),
    [data.debits]
  );

  if (!ready) return null;

  return (
    <div>
      <PageHeader title="Direct Debits" subtitle="Recurring payments" />

      <div className="px-4 mb-4">
        <Widget span="large">
          <WidgetTitle>Total per month</WidgetTitle>
          <div className="text-[30px] font-bold" style={{ color: "var(--red)" }}>
            {fmt(monthlyTotal)}
          </div>
        </Widget>
      </div>

      <div className="px-4 mb-3">
        <button
          onClick={() => setOpen(true)}
          className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-[14px] text-[14px] font-semibold"
          style={{ background: "var(--accent)", color: "white" }}
        >
          <PlusIcon className="w-4 h-4" /> Add direct debit
        </button>
      </div>

      <div className="px-4 space-y-2.5">
        {sorted.length === 0 && (
          <div className="text-[14px] py-8 text-center" style={{ color: "var(--muted)" }}>
            No direct debits yet. Add your subscriptions, rent, phone plan, etc.
          </div>
        )}
        {sorted.map((d) => (
          <div
            key={d.id}
            className="flex items-center justify-between px-3.5 py-3 rounded-[16px] border"
            style={{ background: "var(--surface)", borderColor: "var(--border)", opacity: d.active ? 1 : 0.5 }}
          >
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-medium truncate">{d.name}</div>
              <div className="text-[12px]" style={{ color: "var(--muted)" }}>
                {FREQ_LABEL[d.frequency]} · next {nextOccurrence(d).toLocaleDateString("en-AU", { day: "numeric", month: "short" })} · {d.category}
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-[15px] font-semibold">{fmt(d.amount)}</span>
              <button
                onClick={() => updateDebit(d.id, { active: !d.active })}
                className="text-[11px] font-semibold px-2 py-1 rounded-full"
                style={{ background: "var(--surface-2)", color: "var(--muted)" }}
              >
                {d.active ? "Pause" : "Resume"}
              </button>
              <button onClick={() => removeDebit(d.id)} style={{ color: "var(--muted)" }}>
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Add direct debit">
        <DebitForm
          onSubmit={(payload) => {
            addDebit(payload);
            setOpen(false);
          }}
        />
      </Sheet>

      <div className="h-6" />
    </div>
  );
}

function DebitForm({
  onSubmit,
}: {
  onSubmit: (d: {
    name: string;
    amount: number;
    frequency: DebitFrequency;
    nextDate: string;
    category: string;
    active: boolean;
  }) => void;
}) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<DebitFrequency>("monthly");
  const [nextDate, setNextDate] = useState(todayISO());
  const [category, setCategory] = useState("Subscription");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({ name, amount: parseFloat(amount) || 0, frequency, nextDate, category, active: true });
  }

  return (
    <form onSubmit={submit}>
      <Field label="Name">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Netflix, Rent, Phone plan"
          className={inputClass}
          style={inputStyle}
          required
        />
      </Field>
      <Field label="Amount">
        <input
          type="number"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          className={inputClass}
          style={inputStyle}
          required
        />
      </Field>
      <Field label="Frequency">
        <select value={frequency} onChange={(e) => setFrequency(e.target.value as DebitFrequency)} className={inputClass} style={inputStyle}>
          {Object.entries(FREQ_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Next payment date">
        <input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} className={inputClass} style={inputStyle} required />
      </Field>
      <Field label="Category">
        <input value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass} style={inputStyle} />
      </Field>
      <SubmitButton>Add debit</SubmitButton>
    </form>
  );
}
