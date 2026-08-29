"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CashIcon, ChartIcon, GearIcon, HomeIcon, RepeatIcon, TargetIcon } from "./icons";

const TABS = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/income", label: "Income", icon: CashIcon },
  { href: "/debits", label: "Debits", icon: RepeatIcon },
  { href: "/budget", label: "Budget", icon: ChartIcon },
  { href: "/goals", label: "Goals", icon: TargetIcon },
  { href: "/settings", label: "Settings", icon: GearIcon },
];

export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 backdrop-blur-xl border-t"
      style={{ background: "var(--tabbar-bg)", borderColor: "var(--border)" }}
    >
      <div className="mx-auto max-w-md flex items-stretch justify-between px-1 pt-1.5 pb-[calc(env(safe-area-inset-bottom)+6px)]">
        {TABS.map((tab) => {
          const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className="flex-1 flex flex-col items-center gap-0.5 py-1 rounded-xl transition-colors"
              style={{ color: active ? "var(--accent)" : "var(--muted)" }}
            >
              <Icon className="w-6 h-6" />
              <span className="text-[10px] font-medium">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
