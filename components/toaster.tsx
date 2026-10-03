"use client";

import { Toaster as Sonner } from "sonner";
import { useLocale } from "@/lib/i18n";

/** Toast messages (sonner). Use anywhere: `toast.success("Saved")` / `toast.error("...")` from "sonner". */
export function Toaster() {
  const locale = useLocale();
  const rtl = locale === "ar";
  return <Sonner richColors closeButton dir={rtl ? "rtl" : "ltr"} position={rtl ? "bottom-left" : "bottom-right"} />;
}
