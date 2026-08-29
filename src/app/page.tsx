"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/PageHeader";
import { Widget, WidgetTitle } from "@/components/Widget";
import { ProgressBar, ProgressRing } from "@/components/ProgressBar";
import {
  fmt,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  sumIncome,
  sumExpenses,
  totalMonthlyDebits,
  upcomingDebits,
  todayISO,
} from "@/lib/finance";
import { CashIcon, ChartIcon, PlusIcon, RepeatIcon, TargetIcon } from "@/components/icons";

export default function DashboardPage() {
  const { data, ready } = useStore();

  const stats = useMemo(() => {
    const now = new Date();
    const mStart = startOfMonth(now);
    const mEnd = endOfMonth(now);
    const wStart = startOfWeek(now);
    const wEnd = new Date(wStart.getTime() + 6 * 86400000);

    const monthIncome = sumIncome(data, mStart, mEnd);
    const monthSpend = sumExpenses(data, mStart, mEnd);
    const monthDebits = totalMonthlyDebits(data.debits);
    const net = monthIncome - monthSpend - monthDebits;

    const weekIncome = sumIncome(data, wStart, wEnd);
    const weekByJob = data.jobs
      .map((j) => ({ job: j, total: sumIncome(data, wStart, wEnd, j.id) }))
      .filter((x) => x.total > 0)
      .sort((a, b) => b.total - a.total);

    const todayIncome = data.income.filter((e) => e.date === todayISO()).reduce((s, e) => s + e.amount, 0);

    const debitsUpcoming = upcomingDebits(data.debits, 3);

    const catSpend = data.categories.map((c) => ({
      cat: c,
      spent: sumExpenses(data, mStart, mEnd, c.id),
    }));

    return { monthIncome, monthSpend, monthDebits, net, weekIncome, weekByJob, todayIncome, debitsUpcoming, catSpend };
  }, [data]);

  if (!ready) return null;

  const today = new Date();
  const dayName = today.toLocaleDateString("en-AU", { weekday: "long" });

  return (
    <div>
      <PageHeader title="Money Mate" subtitle={`Happy ${dayName} 👋`} />

      <div className="px-4 flex gap-2 mb-4 overflow-x-auto no-scrollbar">
        <Link
          href="/income"
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap"
          style={{ background: "var(--accent)", color: "white" }}
        >
          <PlusIcon className="w-3.5 h-3.5" /> Log income
        </Link>
        <Link
          href="/budget"
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap border"
          style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
        >
          <PlusIcon className="w-3.5 h-3.5" /> Add expense
        </Link>
      </div>

      <div className="px-4 grid grid-cols-4 gap-3">
        {/* Balance / net this month - large */}
        <Widget span="large">
          <WidgetTitle icon={<ChartIcon className="w-3.5 h-3.5" />}>This Month</WidgetTitle>
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[34px] font-bold leading-none" style={{ color: stats.net >= 0 ? "var(--green)" : "var(--red)" }}>
                {fmt(stats.net)}
              </div>
              <div className="text-[13px] mt-1" style={{ color: "var(--muted)" }}>
                net after debits &amp; spending
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-[15px] font-semibold" style={{ color: "var(--green)" }}>
                {fmt(stats.monthIncome)}
              </div>
              <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                Income
              </div>
            </div>
            <div>
              <div className="text-[15px] font-semibold" style={{ color: "var(--orange)" }}>
                {fmt(stats.monthSpend)}
              </div>
              <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                Spent
              </div>
            </div>
            <div>
              <div className="text-[15px] font-semibold" style={{ color: "var(--red)" }}>
                {fmt(stats.monthDebits)}
              </div>
              <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                Debits
              </div>
            </div>
          </div>
        </Widget>

        {/* Today */}
        <Widget span="medium">
          <WidgetTitle icon={<CashIcon className="w-3.5 h-3.5" />}>Today</WidgetTitle>
          <div className="text-[26px] font-bold leading-none">{fmt(stats.todayIncome)}</div>
          <div className="text-[12px] mt-1" style={{ color: "var(--muted)" }}>
            logged today
          </div>
        </Widget>

        {/* This week */}
        <Widget span="medium">
          <WidgetTitle icon={<CashIcon className="w-3.5 h-3.5" />}>This Week</WidgetTitle>
          <div className="text-[26px] font-bold leading-none">{fmt(stats.weekIncome)}</div>
          <div className="text-[11px] mt-1.5 flex gap-2 flex-wrap" style={{ color: "var(--muted)" }}>
            {stats.weekByJob.slice(0, 2).map(({ job, total }, i) => (
              <span key={job.id}>
                {i > 0 && "· "}
                {job.icon} {fmt(total)}
              </span>
            ))}
            {stats.weekByJob.length > 2 && <span>+{stats.weekByJob.length - 2} more</span>}
            {stats.weekByJob.length === 0 && <span>No income yet this week</span>}
          </div>
        </Widget>

        {/* Upcoming debits */}
        <Widget span="medium">
          <Link href="/debits" className="block">
            <WidgetTitle icon={<RepeatIcon className="w-3.5 h-3.5" />}>Next Debit</WidgetTitle>
          </Link>
          {stats.debitsUpcoming.length === 0 ? (
            <div className="text-[13px]" style={{ color: "var(--muted)" }}>
              No debits added yet
            </div>
          ) : (
            <div className="space-y-1.5">
              {stats.debitsUpcoming.slice(0, 2).map(({ debit }) => (
                <div key={debit.id} className="flex items-center justify-between text-[13px]">
                  <span className="truncate max-w-[90px]">{debit.name}</span>
                  <span className="font-semibold">{fmt(debit.amount)}</span>
                </div>
              ))}
              <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                {stats.debitsUpcoming[0].date.toLocaleDateString("en-AU", { day: "numeric", month: "short" })}
              </div>
            </div>
          )}
        </Widget>

        {/* Budget snapshot */}
        <Widget span="medium">
          <Link href="/budget" className="block">
            <WidgetTitle icon={<ChartIcon className="w-3.5 h-3.5" />}>Budget</WidgetTitle>
          </Link>
          <div className="space-y-2.5">
            {stats.catSpend.slice(0, 2).map(({ cat, spent }) => (
              <div key={cat.id}>
                <div className="flex justify-between items-center gap-1 text-[12px] mb-1">
                  <span className="truncate">
                    {cat.icon} {cat.name}
                  </span>
                  <span className="shrink-0" style={{ color: "var(--muted)" }}>
                    {fmt(spent)}/{fmt(cat.monthlyLimit)}
                  </span>
                </div>
                <ProgressBar value={(spent / cat.monthlyLimit) * 100} color={cat.color} />
              </div>
            ))}
            {stats.catSpend.length === 0 && (
              <div className="text-[13px]" style={{ color: "var(--muted)" }}>
                No categories yet
              </div>
            )}
          </div>
        </Widget>

        {/* Goals */}
        <Widget span="large">
          <Link href="/goals" className="block">
            <WidgetTitle icon={<TargetIcon className="w-3.5 h-3.5" />}>Savings Goals</WidgetTitle>
          </Link>
          {data.goals.length === 0 ? (
            <div className="flex items-center justify-between">
              <div className="text-[13px]" style={{ color: "var(--muted)" }}>
                Set a goal to start saving with a plan.
              </div>
              <Link href="/goals" className="text-[13px] font-semibold" style={{ color: "var(--accent)" }}>
                Add
              </Link>
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto no-scrollbar pt-1 pb-0.5">
              {data.goals.map((g) => {
                const pct = (g.currentAmount / g.targetAmount) * 100;
                return (
                  <div key={g.id} className="flex flex-col items-center gap-1.5 shrink-0 w-[76px]">
                    <ProgressRing value={pct} size={60} color={g.color}>
                      <span className="text-[15px]">{g.emoji}</span>
                    </ProgressRing>
                    <div className="text-[11px] text-center truncate w-full font-medium">{g.name}</div>
                    <div className="text-[10px]" style={{ color: "var(--muted)" }}>
                      {Math.round(pct)}%
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Widget>
      </div>

      <div className="h-6" />
    </div>
  );
}
