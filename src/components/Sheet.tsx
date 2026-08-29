"use client";

import { useEffect } from "react";

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        className="relative w-full max-w-md rounded-t-[24px] p-4 pb-[calc(env(safe-area-inset-bottom)+20px)] max-h-[85vh] overflow-y-auto animate-[slideUp_0.25s_ease-out]"
        style={{ background: "var(--surface)" }}
      >
        <div className="mx-auto w-9 h-1 rounded-full mb-3" style={{ background: "var(--border)" }} />
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[18px] font-semibold">{title}</h2>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center text-[15px]"
            style={{ background: "var(--surface-2)", color: "var(--muted)" }}
          >
            ✕
          </button>
        </div>
        {children}
      </div>
      <style jsx global>{`
        @keyframes slideUp {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block mb-3.5">
      <span className="block text-[13px] font-medium mb-1.5" style={{ color: "var(--muted)" }}>
        {label}
      </span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-[14px] px-3.5 py-2.5 text-[16px] outline-none border";

export const inputStyle = {
  background: "var(--surface-2)",
  borderColor: "var(--border)",
  color: "var(--foreground)",
} as const;

export function SubmitButton({ children, disabled }: { children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="w-full rounded-[14px] py-3 text-[16px] font-semibold mt-1 disabled:opacity-40"
      style={{ background: "var(--accent)", color: "white" }}
    >
      {children}
    </button>
  );
}
