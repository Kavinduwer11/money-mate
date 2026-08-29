export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="px-4 pt-[calc(env(safe-area-inset-top)+16px)] pb-2">
      <h1 className="text-[32px] font-bold tracking-tight">{title}</h1>
      {subtitle && (
        <p className="text-[15px] mt-0.5" style={{ color: "var(--muted)" }}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
