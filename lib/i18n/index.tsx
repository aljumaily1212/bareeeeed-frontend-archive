"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { ApiError, NETWORK_ERROR } from "../api/errors";
import { ar } from "./ar";
import { en, type MessageKey } from "./en";

export type Locale = "ar" | "en";
export type { MessageKey };

export const DEFAULT_LOCALE: Locale = "ar";
export const LOCALE_KEY = "bareeed.locale";

const dictionaries: Record<Locale, Record<MessageKey, string>> = { ar, en };

// ---------- Locale store (localStorage) ----------

const listeners = new Set<() => void>();

function readLocale(): Locale {
  try {
    const v = localStorage.getItem(LOCALE_KEY);
    return v === "en" || v === "ar" ? v : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setLocale(locale: Locale) {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // ignore
  }
  // Apply right away (not only in LocaleSync's effect), so the switch animation captures the new direction.
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  listeners.forEach((l) => l());
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, readLocale, () => DEFAULT_LOCALE);
}

/** Keeps <html lang> and <html dir> in sync with the chosen language. Render once in the root layout. */
export function LocaleSync() {
  const locale = useLocale();
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);
  return null;
}

// ---------- Translation ----------

export type TFunction = (key: MessageKey, vars?: Record<string, string | number>) => string;

/** `const { t, locale } = useT();  t("nav.rates")` */
export function useT() {
  const locale = useLocale();
  const t: TFunction = useCallback(
    (key, vars) => {
      let text = dictionaries[locale][key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, String(v));
      return text;
    },
    [locale],
  );
  return { t, locale };
}

/** Turns any thrown error into a message for the user. Prefers the API's own message. */
export function errorText(err: unknown, t: TFunction): string {
  if (err instanceof ApiError) {
    if (err.status === NETWORK_ERROR) return t("error.network");
    if (err.message) return err.message;
    const key = `error.${err.status}` as MessageKey;
    return key in en ? t(key) : t("error.generic");
  }
  return t("error.generic");
}

/** Inline script for <head>: sets lang/dir before the page paints, so there is no LTR→RTL flash. */
export const localeBootScript = `try{var l=localStorage.getItem("${LOCALE_KEY}");if(l!=="en"&&l!=="ar")l="${DEFAULT_LOCALE}";document.documentElement.lang=l;document.documentElement.dir=l==="ar"?"rtl":"ltr"}catch(e){}`;
