"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/PageHeader";
import { Widget, WidgetTitle } from "@/components/Widget";
import { Sheet, Field, inputClass, inputStyle, SubmitButton } from "@/components/Sheet";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { fmt, startOfWeek, sumIncome, todayISO } from "@/lib/finance";
import { IncomeSource } from "@/lib/types";

export default function IncomePage() {
  const { data, ready, addIncome, removeIncome } = useStore();
  const [sheet, setSheet] = useState<IncomeSource | null>(null);

  const week = useMemo(() => {
    const wStart = startOfWeek();
    const wEnd = new Date(wStart.getTime() + 6 * 86400000);
    return {
      auspost: sumIncome(data, wStart, wEnd, "auspost"),
      ubereats: sumIncome(data, wStart, wEnd, "ubereats"),
    };
  }, [data]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof data.income>();
    for (const e of data.income) {
      if (!map.has(e.date)) map.set(e.date, []);
      map.get(e.date)!.push(e);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [data]);

  if (!ready) return null;

  return (
    <div>
      <PageHeader title="Income" subtitle="AusPost + Uber Eats" />

      <div className="px-4 grid grid-cols-2 gap-3 mb-4">
        <Widget span="small" className="!col-span-1">
          <WidgetTitle>This week · AusPost</WidgetTitle>
          <div className="text-[22px] font-bold">{fmt(week.auspost)}</div>
        </Widget>
        <Widget span="small" className="!col-span-1">
          <WidgetTitle>This week · Uber</WidgetTitle>
          <div className="text-[22px] font-bold">{fmt(week.ubereats)}</div>
        </Widget>
      </div>

      <div className="px-4 flex gap-2 mb-5">
        <button
          onClick={() => setSheet("auspost")}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-[14px] text-[14px] font-semibold"
          style={{ background: "var(--accent)", color: "white" }}
        >
          <PlusIcon className="w-4 h-4" /> AusPost shift
        </button>
        <button
          onClick={() => setSheet("ubereats")}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-[14px] text-[14px] font-semibold"
          style={{ background: "var(--green)", color: "white" }}
        >
          <PlusIcon className="w-4 h-4" /> Uber Eats
        </button>
      </div>

      <div className="px-4">
        <h3 className="text-[13px] font-semibold uppercase mb-2" style={{ color: "var(--muted)" }}>
          History
        </h3>
        {grouped.length === 0 && (
          <div className="text-[14px] py-8 text-center" style={{ color: "var(--muted)" }}>
            No income logged yet.
          </div>
        )}
        <div className="space-y-4">
          {grouped.map(([date, entries]) => (
            <div key={date}>
              <div className="text-[12px] font-medium mb-1.5" style={{ color: "var(--muted)" }}>
                {new Date(date + "T00:00:00").toLocaleDateString("en-AU", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
              </div>
              <div className="rounded-[16px] overflow-hidden border" style={{ borderColor: "var(--border)" }}>
                {entries.map((e, i) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between px-3.5 py-3"
                    style={{
                      background: "var(--surface)",
                      borderTop: i > 0 ? "1px solid var(--border)" : undefined,
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[14px]"
                        style={{ background: e.source === "auspost" ? "#007aff22" : "#34c75922" }}
                      >
                        {e.source === "auspost" ? "📮" : "🛵"}
                      </div>
                      <div>
                        <div className="text-[14px] font-medium">
                          {e.source === "auspost" ? "AusPost" : "Uber Eats"}
                        </div>
                        {e.hours && (
                          <div className="text-[12px]" style={{ color: "var(--muted)" }}>
                            {e.hours}h
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-[15px] font-semibold">{fmt(e.amount)}</span>
                      <button onClick={() => removeIncome(e.id)} style={{ color: "var(--muted)" }}>
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <AddIncomeSheet
        source={sheet}
        onClose={() => setSheet(null)}
        rate={data.settings.auspostRate}
        onAdd={addIncome}
      />

      <div className="h-6" />
    </div>
  );
}

function AddIncomeSheet({
  source,
  onClose,
  rate,
  onAdd,
}: {
  source: IncomeSource | null;
  onClose: () => void;
  rate: number;
  onAdd: (e: { date: string; source: IncomeSource; hours?: number; amount: number; note?: string }) => void;
}) {
  const [date, setDate] = useState(todayISO());
  const [hours, setHours] = useState("8");
  const [amount, setAmount] = useState("");

  const computedAuspost = (parseFloat(hours) || 0) * rate;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!source) return;
    if (source === "auspost") {
      onAdd({ date, source, hours: parseFloat(hours) || 0, amount: computedAuspost });
    } else {
      onAdd({ date, source, amount: parseFloat(amount) || 0 });
    }
    setHours("8");
    setAmount("");
    onClose();
  }

  return (
    <Sheet open={!!source} onClose={onClose} title={source === "auspost" ? "Log AusPost shift" : "Log Uber Eats"}>
      <form onSubmit={submit}>
        <Field label="Date">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} style={inputStyle} required />
        </Field>
        {source === "auspost" ? (
          <>
            <Field label="Hours worked">
              <input
                type="number"
                step="0.25"
                min="0"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className={inputClass}
                style={inputStyle}
                required
              />
            </Field>
            <div className="text-[13px] mb-3.5 px-1" style={{ color: "var(--muted)" }}>
              At {fmt(rate)}/hr → <span className="font-semibold" style={{ color: "var(--foreground)" }}>{fmt(computedAuspost)}</span>
            </div>
          </>
        ) : (
          <Field label="Amount earned">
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
        )}
        <SubmitButton>Add</SubmitButton>
      </form>
    </Sheet>
  );
}
