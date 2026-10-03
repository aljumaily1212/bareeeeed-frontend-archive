"use client";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import type { ShipmentStatus } from "@/lib/api/types";
import { CURRENCY } from "@/lib/config";
import { useT, type Locale, type MessageKey } from "@/lib/i18n";
import { STATUS_COLOR } from "@/lib/status";

// Small shared building blocks so every page looks and behaves the same.

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>;
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 disabled:bg-brand-200",
  secondary: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:text-slate-400",
  ghost: "text-slate-600 hover:bg-slate-100 disabled:text-slate-300",
  danger: "text-red-600 hover:bg-red-50 disabled:text-red-300",
};

export function Button({
  variant = "primary",
  loading = false,
  className = "",
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed ${BUTTON_STYLES[variant]} ${className}`}
    >
      {loading && (
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      )}
      {children}
    </button>
  );
}

/** Label + input + error. `error` is a translation key from the zod schema. */
export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      <FieldError error={error} fallback={hint} />
    </label>
  );
}

export function FieldError({ error, fallback }: { error?: string; fallback?: string }) {
  const { t } = useT();
  if (error) return <span className="mt-1 block text-xs text-red-600">{t(error as MessageKey)}</span>;
  if (fallback) return <span className="mt-1 block text-xs text-slate-500">{fallback}</span>;
  return null;
}

const INPUT =
  "w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-brand-500";

export function Input({ invalid, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input {...props} className={`${INPUT} ${invalid ? "border-red-400" : "border-slate-300"} ${className}`} />;
}

export function Select({ invalid, className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return <select {...props} className={`${INPUT} ${invalid ? "border-red-400" : "border-slate-300"} ${className}`} />;
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
      <p className="font-medium text-slate-700">{title}</p>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useT();
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center" role="alert">
      <p className="font-medium text-red-800">{t("common.loadFailed")}</p>
      <p className="mt-1 text-sm text-red-700">{message}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status: ShipmentStatus }) {
  const { t } = useT();
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOR[status]}`}>
      {t(`status.${status}`)}
    </span>
  );
}

/** "→" that points the right way in both English (LTR) and Arabic (RTL). */
export function Arrow() {
  return (
    <span className="inline-block rtl:rotate-180" aria-hidden>
      →
    </span>
  );
}

// Numbers and dates always use Latin digits so they match what the API and the app show.
const intlLocale = (locale: Locale) => (locale === "ar" ? "ar-IQ-u-nu-latn" : "en-GB");

// Prices always look like "$23.00" (same as the app) in both languages.
// Show them inside dir="ltr" when they sit next to Arabic text.
export function money(value: number, _locale?: Locale) {
  void _locale;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: CURRENCY }).format(value);
}

export function shortDate(iso: string, locale: Locale) {
  return new Date(iso).toLocaleDateString(intlLocale(locale), { day: "numeric", month: "short", year: "numeric" });
}
