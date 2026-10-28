"use client";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import type { ShipmentStatus } from "@/lib/api/types";
import { CURRENCY } from "@/lib/config";
import { statusLabel } from "@/lib/display";
import { useT, type Locale, type MessageKey } from "@/lib/i18n";
import { STATUS_COLOR } from "@/lib/status";
import { Badge } from "@/components/ui/badge";
import { Button as UIButton, buttonVariants } from "@/components/ui/button";
import { Card as UICard } from "@/components/ui/card";
import { Input as UIInput } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

// Shared building blocks so every page looks and behaves the same.
// They are thin wrappers around shadcn/ui (components/ui/*), so pages keep a simple API
// and every control has the same height (36px), radius and spacing.

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <UICard className={cn("block gap-0 p-6 shadow-sm", className)}>{children}</UICard>;
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

// Our names → shadcn's variants
const VARIANT = { primary: "default", secondary: "outline", ghost: "ghost", danger: "destructive" } as const;

/**
 * The look of <Button> for a Link or an <a> (and small text buttons), so actions are buttons, not underlined links.
 * Small by default.
 */
export function buttonClass(variant: ButtonVariant = "secondary", className = "", size: "sm" | "default" = "sm") {
  return cn(buttonVariants({ variant: VARIANT[variant], size }), className);
}

export function Button({
  variant = "primary",
  loading = false,
  className = "",
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  return (
    <UIButton {...props} variant={VARIANT[variant]} disabled={disabled || loading} className={className}>
      {loading && (
        <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      )}
      {children}
    </UIButton>
  );
}

/** Label + input + error. `error` is a translation key from the zod schema. */
export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-2">
      <span className="block text-sm font-medium text-foreground">{label}</span>
      {children}
      <FieldError error={error} fallback={hint} />
    </label>
  );
}

export function FieldError({ error, fallback }: { error?: string; fallback?: string }) {
  const { t } = useT();
  if (error) return <span className="block text-xs text-destructive">{t(error as MessageKey)}</span>;
  if (fallback) return <span className="block text-xs text-muted-foreground">{fallback}</span>;
  return null;
}

export function Input({ invalid, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <UIInput {...props} aria-invalid={invalid || undefined} className={className} />;
}

export function Select({
  invalid,
  className = "",
  ...props
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> & { invalid?: boolean }) {
  return <NativeSelect {...props} aria-invalid={invalid || undefined} className={cn("w-full", className)} />;
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
      <p className="font-medium text-foreground">{title}</p>
      {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useT();
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center" role="alert">
      <p className="font-medium text-red-800">{t("common.loadFailed")}</p>
      <p className="mt-1.5 text-sm text-red-700">{message}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-5" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
}

/** The shipment's status; "arrived in Iraq" shows the warehouse that holds it (`warehouse`, Baghdad by default). */
/** `city` (customer pages): a shipment still in Baghdad for another city shows "On the way to …". */
export function StatusBadge({ status, warehouse, city }: { status: ShipmentStatus; warehouse?: string | null; city?: string }) {
  const { t, locale } = useT();
  return (
    <Badge variant="secondary" className={cn("h-auto whitespace-normal border-transparent text-center", STATUS_COLOR[status])}>
      {statusLabel(status, warehouse, t, locale, true, city)}
    </Badge>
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

// Whole dinars, no decimals: "IQD 21,000" in English, "21,000 د.ع." in Arabic (Latin digits).
export function money(value: number, locale: Locale = "en") {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(value);
}

export function shortDate(iso: string, locale: Locale) {
  return new Date(iso).toLocaleDateString(intlLocale(locale), { day: "numeric", month: "short", year: "numeric" });
}

export function dateTime(iso: string, locale: Locale) {
  return new Date(iso).toLocaleString(intlLocale(locale), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeOnly(ms: number, locale: Locale) {
  return new Date(ms).toLocaleTimeString(intlLocale(locale), { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/** Green pulsing dot + "Live · updated 10:42:05" for pages that refresh themselves. */
export function LiveBadge({ updatedAt }: { updatedAt: number | null }) {
  const { t, locale } = useT();
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
      <span className="relative flex size-2" aria-hidden>
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
        <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
      </span>
      {t("account.live")}
      {updatedAt !== null && <span className="text-emerald-600/80">· {t("account.updatedAt", { time: timeOnly(updatedAt, locale) })}</span>}
    </span>
  );
}
