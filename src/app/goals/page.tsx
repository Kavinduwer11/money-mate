"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/PageHeader";
import { Widget } from "@/components/Widget";
import { ProgressRing } from "@/components/ProgressBar";
import { Sheet, Field, inputClass, inputStyle, SubmitButton } from "@/components/Sheet";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { fmt, requiredWeeklySaving, weeksRemaining } from "@/lib/finance";

const EMOJI_CHOICES = ["🏝️", "🚗", "🏠", "💻", "📱", "🎓", "💍", "✈️", "🛟", "🎉"];
const COLOR_CHOICES = ["#007AFF", "#34C759", "#FF9500", "#AF52DE", "#FF2D55", "#5AC8FA"];

export default function GoalsPage() {
  const { data, ready, addGoal, updateGoal, removeGoal } = useStore();
  const [open, setOpen] = useState(false);
  const [contributeFor, setContributeFor] = useState<string | null>(null);

  if (!ready) return null;

  return (
    <div>
      <PageHeader title="Savings Goals" subtitle="Save with a plan" />

      <div className="px-4 mb-3">
        <button
          onClick={() => setOpen(true)}
          className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-[14px] text-[14px] font-semibold"
          style={{ background: "var(--accent)", color: "white" }}
        >
          <PlusIcon className="w-4 h-4" /> New savings goal
        </button>
      </div>

      <div className="px-4 space-y-3">
        {data.goals.length === 0 && (
          <div className="text-[14px] py-8 text-center" style={{ color: "var(--muted)" }}>
            No goals yet. Try &quot;Emergency fund&quot; or &quot;New laptop&quot;.
          </div>
        )}
        {data.goals.map((g) => {
          const pct = (g.currentAmount / g.targetAmount) * 100;
          const weekly = requiredWeeklySaving(g.targetAmount, g.currentAmount, g.targetDate);
          const weeks = weeksRemaining(g.targetDate);
          const done = g.currentAmount >= g.targetAmount;
          return (
            <Widget key={g.id} span="large">
              <div className="flex items-center gap-3.5">
                <ProgressRing value={pct} size={64} color={g.color}>
                  <span className="text-[20px]">{g.emoji}</span>
                </ProgressRing>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-semibold truncate">{g.name}</span>
                    <button onClick={() => removeGoal(g.id)} style={{ color: "var(--muted)" }}>
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-[13px]" style={{ color: "var(--muted)" }}>
                    {fmt(g.currentAmount)} of {fmt(g.targetAmount)}
                  </div>
                  <div className="text-[12px] mt-0.5" style={{ color: done ? "var(--green)" : "var(--muted)" }}>
                    {done
                      ? "Goal reached! 🎉"
                      : `${fmt(weekly)}/wk needed · ${weeks} wk${weeks === 1 ? "" : "s"} left`}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setContributeFor(g.id)}
                className="w-full mt-3 py-2 rounded-[12px] text-[13px] font-semibold border"
                style={{ borderColor: "var(--border)" }}
              >
                Add contribution
              </button>
            </Widget>
          );
        })}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="New savings goal">
        <GoalForm
          onSubmit={(g) => {
            addGoal(g);
            setOpen(false);
          }}
        />
      </Sheet>

      <Sheet open={!!contributeFor} onClose={() => setContributeFor(null)} title="Add contribution">
        <ContributeForm
          onSubmit={(amount) => {
            if (!contributeFor) return;
            const g = data.goals.find((x) => x.id === contributeFor);
            if (g) updateGoal(g.id, { currentAmount: g.currentAmount + amount });
            setContributeFor(null);
          }}
        />
      </Sheet>

      <div className="h-6" />
    </div>
  );
}

function GoalForm({
  onSubmit,
}: {
  onSubmit: (g: { name: string; emoji: string; targetAmount: number; currentAmount: number; targetDate: string; color: string }) => void;
}) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(EMOJI_CHOICES[0]);
  const [target, setTarget] = useState("");
  const [current, setCurrent] = useState("0");
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    return d.toISOString().slice(0, 10);
  });
  const [color, setColor] = useState(COLOR_CHOICES[0]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      name,
      emoji,
      targetAmount: parseFloat(target) || 0,
      currentAmount: parseFloat(current) || 0,
      targetDate: date,
      color,
    });
  }

  return (
    <form onSubmit={submit}>
      <Field label="Goal name">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bali trip" className={inputClass} style={inputStyle} required />
      </Field>
      <Field label="Icon">
        <div className="flex flex-wrap gap-2">
          {EMOJI_CHOICES.map((em) => (
            <button
              type="button"
              key={em}
              onClick={() => setEmoji(em)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[16px] border-2"
              style={{ borderColor: emoji === em ? "var(--accent)" : "transparent", background: "var(--surface-2)" }}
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
      <Field label="Target amount">
        <input type="number" step="1" min="0" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="0" className={inputClass} style={inputStyle} required />
      </Field>
      <Field label="Already saved">
        <input type="number" step="1" min="0" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} style={inputStyle} />
      </Field>
      <Field label="Target date">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} style={inputStyle} required />
      </Field>
      <SubmitButton>Create goal</SubmitButton>
    </form>
  );
}

function ContributeForm({ onSubmit }: { onSubmit: (amount: number) => void }) {
  const [amount, setAmount] = useState("");
  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(parseFloat(amount) || 0);
    setAmount("");
  }
  return (
    <form onSubmit={submit}>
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
          autoFocus
        />
      </Field>
      <SubmitButton>Add to goal</SubmitButton>
    </form>
  );
}
