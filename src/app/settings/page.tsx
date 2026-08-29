"use client";

import { useRef } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/PageHeader";
import { inputStyle } from "@/components/Sheet";
import { STORAGE_KEY } from "@/lib/defaults";

export default function SettingsPage() {
  const { data, ready, updateSettings, replaceAll, resetAll } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);

  if (!ready) return null;

  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `money-mate-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importData(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        replaceAll(parsed);
        alert("Backup restored.");
      } catch {
        alert("That file doesn't look like a valid Money Mate backup.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function handleReset() {
    if (confirm("This will erase all your data on this device. Are you sure?")) {
      resetAll();
    }
  }

  return (
    <div>
      <PageHeader title="Settings" />

      <div className="px-4 space-y-5">
        <Section title="Income">
          <Row label="AusPost hourly rate">
            <div className="flex items-center gap-1">
              <span style={{ color: "var(--muted)" }}>$</span>
              <input
                type="number"
                step="0.05"
                min="0"
                value={data.settings.auspostRate}
                onChange={(e) => updateSettings({ auspostRate: parseFloat(e.target.value) || 0 })}
                className="w-20 rounded-[10px] px-2 py-1.5 text-[15px] outline-none border text-right"
                style={inputStyle}
              />
            </div>
          </Row>
        </Section>

        <Section title="Appearance">
          <Row label="Theme">
            <div className="flex gap-1 rounded-full p-1" style={{ background: "var(--surface-2)" }}>
              {(["system", "light", "dark"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => updateSettings({ theme: t })}
                  className="px-3 py-1 rounded-full text-[12px] font-semibold capitalize"
                  style={{
                    background: data.settings.theme === t ? "var(--accent)" : "transparent",
                    color: data.settings.theme === t ? "white" : "var(--foreground)",
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </Row>
        </Section>

        <Section title="Backup">
          <button
            onClick={exportData}
            className="w-full text-left px-3.5 py-3 rounded-[14px] border text-[14px] font-medium mb-2"
            style={{ borderColor: "var(--border)" }}
          >
            Export backup (.json)
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full text-left px-3.5 py-3 rounded-[14px] border text-[14px] font-medium"
            style={{ borderColor: "var(--border)" }}
          >
            Import backup (.json)
          </button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={importData} />
          <p className="text-[12px] mt-2 px-1" style={{ color: "var(--muted)" }}>
            Your data lives only on this device (localStorage key &quot;{STORAGE_KEY}&quot;). Export a backup
            before clearing browser data or switching devices.
          </p>
        </Section>

        <Section title="Danger zone">
          <button
            onClick={handleReset}
            className="w-full text-left px-3.5 py-3 rounded-[14px] border text-[14px] font-medium"
            style={{ borderColor: "var(--red)", color: "var(--red)" }}
          >
            Erase all data
          </button>
        </Section>

        <p className="text-center text-[12px] pb-4" style={{ color: "var(--muted)" }}>
          Money Mate · runs entirely in your browser
        </p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[13px] font-semibold uppercase mb-2" style={{ color: "var(--muted)" }}>
        {title}
      </h3>
      <div className="rounded-[16px] border p-1" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        {children}
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-3 py-2.5">
      <span className="text-[14px]">{label}</span>
      {children}
    </div>
  );
}
