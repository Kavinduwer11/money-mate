"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { fortnightPeriod, monthPeriod, periodLabel, PeriodPreset } from "@/lib/periods";
import { buildStatement } from "@/lib/statement";
import { todayISO } from "@/lib/finance";
import { inputClass, inputStyle } from "@/components/Sheet";

const PRESET_LABEL: Record<PeriodPreset, string> = {
  fortnight: "Fortnight",
  month: "Month",
  custom: "Custom",
};

export function StatementsSection() {
  const { data } = useStore();
  const [preset, setPreset] = useState<PeriodPreset>("fortnight");
  const [offset, setOffset] = useState(0);
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 13);
    return d.toISOString().slice(0, 10);
  });
  const [customEnd, setCustomEnd] = useState(todayISO());
  const [exporting, setExporting] = useState<"pdf" | "excel" | null>(null);

  const range = useMemo(() => {
    if (preset === "fortnight") return fortnightPeriod(offset);
    if (preset === "month") return monthPeriod(offset);
    return { start: new Date(customStart + "T00:00:00"), end: new Date(customEnd + "T00:00:00") };
  }, [preset, offset, customStart, customEnd]);

  const label = periodLabel(range.start, range.end);

  function changePreset(p: PeriodPreset) {
    setPreset(p);
    setOffset(0);
  }

  async function handleExport(kind: "pdf" | "excel") {
    setExporting(kind);
    try {
      const statement = buildStatement(data, range.start, range.end);
      if (kind === "pdf") {
        const { exportStatementPdf } = await import("@/lib/exportPdf");
        await exportStatementPdf(statement, label, data.settings.currency);
      } else {
        const { exportStatementExcel } = await import("@/lib/exportExcel");
        await exportStatementExcel(statement, label);
      }
    } finally {
      setExporting(null);
    }
  }

  return (
    <div>
      <h3 className="text-[13px] font-semibold uppercase mb-2" style={{ color: "var(--muted)" }}>
        Statements
      </h3>
      <div className="rounded-[16px] border p-3.5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="flex gap-1 rounded-full p-1 mb-3" style={{ background: "var(--surface-2)" }}>
          {(Object.keys(PRESET_LABEL) as PeriodPreset[]).map((p) => (
            <button
              key={p}
              onClick={() => changePreset(p)}
              className="flex-1 py-1.5 rounded-full text-[12px] font-semibold"
              style={{
                background: preset === p ? "var(--accent)" : "transparent",
                color: preset === p ? "white" : "var(--foreground)",
              }}
            >
              {PRESET_LABEL[p]}
            </button>
          ))}
        </div>

        {preset === "custom" ? (
          <div className="flex gap-2 mb-3">
            <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className={inputClass} style={inputStyle} />
            <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className={inputClass} style={inputStyle} />
          </div>
        ) : (
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={() => setOffset((o) => o - 1)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[15px]"
              style={{ background: "var(--surface-2)" }}
              aria-label="Previous period"
            >
              ‹
            </button>
            <span className="text-[13px] font-medium">{label}</span>
            <button
              onClick={() => setOffset((o) => o + 1)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[15px]"
              style={{ background: "var(--surface-2)" }}
              aria-label="Next period"
            >
              ›
            </button>
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={() => handleExport("pdf")}
            disabled={exporting !== null}
            className="flex-1 py-2.5 rounded-[12px] text-[13px] font-semibold disabled:opacity-50"
            style={{ background: "var(--accent)", color: "white" }}
          >
            {exporting === "pdf" ? "Generating…" : "Export PDF"}
          </button>
          <button
            onClick={() => handleExport("excel")}
            disabled={exporting !== null}
            className="flex-1 py-2.5 rounded-[12px] text-[13px] font-semibold border disabled:opacity-50"
            style={{ borderColor: "var(--border)" }}
          >
            {exporting === "excel" ? "Generating…" : "Export Excel"}
          </button>
        </div>
      </div>
    </div>
  );
}
