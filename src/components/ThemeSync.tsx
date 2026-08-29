"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";

export function ThemeSync() {
  const { data, ready } = useStore();
  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    if (data.settings.theme === "system") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", data.settings.theme);
    }
  }, [data.settings.theme, ready]);
  return null;
}
