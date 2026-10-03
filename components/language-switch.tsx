"use client";

import { setLocale, useT } from "@/lib/i18n";

/** Button that switches between Arabic and English. Shows the name of the OTHER language. */
export function LanguageSwitch({ className = "" }: { className?: string }) {
  const { t, locale } = useT();
  return (
    <button
      type="button"
      onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
      className={`rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 ${className}`}
    >
      {t("lang.switch")}
    </button>
  );
}
