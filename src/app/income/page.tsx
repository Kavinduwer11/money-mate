"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/PageHeader";
import { Widget, WidgetTitle } from "@/components/Widget";
import { Sheet, Field, inputClass, inputStyle, SubmitButton } from "@/components/Sheet";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { fmt, startOfWeek, sumIncome, todayISO } from "@/lib/finance";
import { Job, PayType } from "@/lib/types";

const JOB_EMOJI_CHOICES = ["💼", "📮", "🛵", "🚕", "🎨", "💻", "🏗️", "🍳", "✂️", "🧹", "🎓", "🛒"];
const JOB_COLOR_CHOICES = ["#007AFF", "#34C759", "#FF9500", "#AF52DE", "#FF2D55", "#5AC8FA", "#FFCC00"];

export default function IncomePage() {
  const { data, ready, addIncome, removeIncome } = useStore();
  const [logJob, setLogJob] = useState<Job | null>(null);
  const [manageOpen, setManageOpen] = useState(false);

  const activeJobs = useMemo(() => data.jobs.filter((j) => j.active), [data.jobs]);

  const weekByJob = useMemo(() => {
    const wStart = startOfWeek();
    const wEnd = new Date(wStart.getTime() + 6 * 86400000);
    return data.jobs.map((j) => ({ job: j, total: sumIncome(data, wStart, wEnd, j.id) }));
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
      <PageHeader title="Income" subtitle="All your jobs in one place" />

      <div className="px-4 flex gap-3 mb-4 overflow-x-auto no-scrollbar">
        {weekByJob.filter(({ job }) => job.active).map(({ job, total }) => (
          <Widget key={job.id} span="small" className="!col-span-1 shrink-0 !w-[130px]">
            <WidgetTitle>
              {job.icon} {job.name}
            </WidgetTitle>
            <div className="text-[20px] font-bold">{fmt(total)}</div>
            <div className="text-[11px]" style={{ color: "var(--muted)" }}>
              this week
            </div>
          </Widget>
        ))}
        {activeJobs.length === 0 && (
          <div className="text-[13px] py-2" style={{ color: "var(--muted)" }}>
            No active jobs. Add one below to start logging income.
          </div>
        )}
      </div>

      <div className="px-4 flex gap-2 mb-2 overflow-x-auto no-scrollbar">
        {activeJobs.map((job) => (
          <button
            key={job.id}
            onClick={() => setLogJob(job)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0"
            style={{ background: job.color, color: "white" }}
          >
            <PlusIcon className="w-3.5 h-3.5" /> {job.icon} {job.name}
          </button>
        ))}
      </div>

      <div className="px-4 mb-5">
        <button
          onClick={() => setManageOpen(true)}
          className="text-[13px] font-semibold"
          style={{ color: "var(--accent)" }}
        >
          Manage jobs ({data.jobs.length})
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
                        style={{ background: "var(--surface-2)" }}
                      >
                        {e.jobIcon}
                      </div>
                      <div>
                        <div className="text-[14px] font-medium">{e.jobName}</div>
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
        job={logJob}
        onClose={() => setLogJob(null)}
        onAdd={addIncome}
      />

      <ManageJobsSheet open={manageOpen} onClose={() => setManageOpen(false)} />

      <div className="h-6" />
    </div>
  );
}

function AddIncomeSheet({
  job,
  onClose,
  onAdd,
}: {
  job: Job | null;
  onClose: () => void;
  onAdd: (e: { date: string; jobId: string; jobName: string; jobIcon: string; hours?: number; amount: number }) => void;
}) {
  const [date, setDate] = useState(todayISO());
  const [hours, setHours] = useState("8");
  const [amount, setAmount] = useState("");

  const computedHourly = job?.payType === "hourly" ? (parseFloat(hours) || 0) * (job.hourlyRate || 0) : 0;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!job) return;
    if (job.payType === "hourly") {
      onAdd({ date, jobId: job.id, jobName: job.name, jobIcon: job.icon, hours: parseFloat(hours) || 0, amount: computedHourly });
    } else {
      onAdd({ date, jobId: job.id, jobName: job.name, jobIcon: job.icon, amount: parseFloat(amount) || 0 });
    }
    setHours("8");
    setAmount("");
    onClose();
  }

  return (
    <Sheet open={!!job} onClose={onClose} title={job ? `Log ${job.name}` : ""}>
      <form onSubmit={submit}>
        <Field label="Date">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} style={inputStyle} required />
        </Field>
        {job?.payType === "hourly" ? (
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
              At {fmt(job.hourlyRate || 0)}/hr → <span className="font-semibold" style={{ color: "var(--foreground)" }}>{fmt(computedHourly)}</span>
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

function ManageJobsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, addJob, updateJob, removeJob } = useStore();
  const [formOpen, setFormOpen] = useState(false);

  return (
    <Sheet open={open} onClose={onClose} title="Manage jobs">
      <div className="space-y-2 mb-4">
        {data.jobs.map((job) => (
          <div
            key={job.id}
            className="flex items-center justify-between px-3.5 py-3 rounded-[14px] border"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)", opacity: job.active ? 1 : 0.5 }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-[18px]">{job.icon}</span>
              <div className="min-w-0">
                <div className="text-[14px] font-medium truncate">{job.name}</div>
                <div className="text-[12px]" style={{ color: "var(--muted)" }}>
                  {job.payType === "hourly" ? `${fmt(job.hourlyRate || 0)}/hr` : "Variable pay"}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => updateJob(job.id, { active: !job.active })}
                className="text-[11px] font-semibold px-2 py-1 rounded-full"
                style={{ background: "var(--surface)", color: "var(--muted)" }}
              >
                {job.active ? "Pause" : "Resume"}
              </button>
              <button onClick={() => removeJob(job.id)} style={{ color: "var(--muted)" }}>
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {data.jobs.length === 0 && (
          <div className="text-[13px] py-4 text-center" style={{ color: "var(--muted)" }}>
            No jobs yet.
          </div>
        )}
      </div>

      {formOpen ? (
        <JobForm
          onSubmit={(j) => {
            addJob(j);
            setFormOpen(false);
          }}
          onCancel={() => setFormOpen(false)}
        />
      ) : (
        <button
          onClick={() => setFormOpen(true)}
          className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-[14px] text-[14px] font-semibold border"
          style={{ borderColor: "var(--border)" }}
        >
          <PlusIcon className="w-4 h-4" /> Add job
        </button>
      )}
    </Sheet>
  );
}

function JobForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (j: { name: string; icon: string; color: string; payType: PayType; hourlyRate?: number; active: boolean }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(JOB_EMOJI_CHOICES[0]);
  const [color, setColor] = useState(JOB_COLOR_CHOICES[0]);
  const [payType, setPayType] = useState<PayType>("hourly");
  const [rate, setRate] = useState("25");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      name,
      icon,
      color,
      payType,
      hourlyRate: payType === "hourly" ? parseFloat(rate) || 0 : undefined,
      active: true,
    });
  }

  return (
    <form onSubmit={submit} className="pt-1 border-t" style={{ borderColor: "var(--border)" }}>
      <div className="h-1" />
      <Field label="Job name">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bunnings, Tutoring" className={inputClass} style={inputStyle} required />
      </Field>
      <Field label="Icon">
        <div className="flex flex-wrap gap-2">
          {JOB_EMOJI_CHOICES.map((em) => (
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
          {JOB_COLOR_CHOICES.map((c) => (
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
      <Field label="Pay type">
        <div className="flex gap-1 rounded-full p-1" style={{ background: "var(--surface-2)" }}>
          {(["hourly", "variable"] as const).map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setPayType(t)}
              className="flex-1 py-1.5 rounded-full text-[13px] font-semibold capitalize"
              style={{
                background: payType === t ? "var(--accent)" : "transparent",
                color: payType === t ? "white" : "var(--foreground)",
              }}
            >
              {t === "hourly" ? "Hourly rate" : "Varies each time"}
            </button>
          ))}
        </div>
      </Field>
      {payType === "hourly" && (
        <Field label="Hourly rate">
          <input type="number" step="0.05" min="0" value={rate} onChange={(e) => setRate(e.target.value)} className={inputClass} style={inputStyle} required />
        </Field>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="flex-1 py-2.5 rounded-[14px] text-[14px] font-semibold border" style={{ borderColor: "var(--border)" }}>
          Cancel
        </button>
        <div className="flex-1">
          <SubmitButton>Add job</SubmitButton>
        </div>
      </div>
    </form>
  );
}
