import React from "react";

export function Widget({
  span = "small",
  className = "",
  children,
}: {
  span?: "small" | "medium" | "large";
  className?: string;
  children: React.ReactNode;
}) {
  const spanClass =
    span === "large" ? "col-span-4" : span === "medium" ? "col-span-2" : "col-span-2 sm:col-span-1";
  return (
    <div
      className={`${spanClass} rounded-[22px] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.06)] border ${className}`}
      style={{ background: "var(--surface)", borderColor: "var(--border)" }}
    >
      {children}
    </div>
  );
}

export function WidgetTitle({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 mb-2" style={{ color: "var(--muted)" }}>
      {icon}
      <span className="text-[13px] font-semibold tracking-wide uppercase">{children}</span>
    </div>
  );
}
