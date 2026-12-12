"use client";

import { useEffect } from "react";
import { localTheme } from "@/lib/theme";
import { useThemeStore } from "@/store/useThemeStore";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const apply = () => {
      const { theme, userOverride } = useThemeStore.getState();
      const next = userOverride ? theme : localTheme();
      document.documentElement.dataset.theme = next;
      if (theme !== next) useThemeStore.setState({ theme: next });
    };
    apply();
    const unsubscribe = useThemeStore.subscribe(apply);
    const timer = setInterval(apply, 30_000);
    document.addEventListener("visibilitychange", apply);
    return () => {
      unsubscribe();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", apply);
    };
  }, []);

  return <>{children}</>;
}
