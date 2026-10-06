"use client";

import { Moon, Sun } from "lucide-react";
import { useT } from "@/lib/i18n";
import { setTheme, useTheme } from "@/lib/theme";

/** Button that switches between light and dark mode. Shows the icon of the mode you will switch TO. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { t } = useT();
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const label = next === "dark" ? t("theme.toDark") : t("theme.toLight");
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={label}
      title={label}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 ${className}`}
    >
      {next === "dark" ? <Moon className="h-4 w-4" aria-hidden /> : <Sun className="h-4 w-4" aria-hidden />}
    </button>
  );
}
