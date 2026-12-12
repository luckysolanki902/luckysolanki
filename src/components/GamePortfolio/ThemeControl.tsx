"use client";

import { Moon, Sun } from "lucide-react";
import { useThemeStore } from "@/store/useThemeStore";
import styles from "./Portfolio.module.css";

export function ThemeControl() {
  const { theme, toggleTheme } = useThemeStore();
  const label = theme === "dark" ? "Switch to day mode" : "Switch to night mode";
  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <button type="button" className={styles.themeControl} aria-label={label} title={label} onClick={toggleTheme}>
      <Icon size={19} aria-hidden="true"/>
    </button>
  );
}
