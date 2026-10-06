"use client";

import { useId } from "react";
import { useT } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

// Bareeeeed logo: parcel icon + the name in one solid color.
// The same icon file is in public/brand/icon.svg (and app/icon.svg for the browser tab).

/** The parcel icon. */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  const id = useId(); // unique gradient id, so several logos on one page don't clash
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="28" fill={`url(#${id})`} />
      <path d="M60 24 L92 40 L60 56 L28 40 Z" fill="#fff" />
      <path d="M28 40 L60 56 L60 96 L28 80 Z" fill="#fff" fillOpacity="0.85" />
      <path d="M92 40 L92 80 L60 96 L60 56 Z" fill="#fff" fillOpacity="0.62" />
      <path d="M44 32 L76 48 L76 61" fill="none" stroke="#6366f1" strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** The name: "Bareeeeed" / "بريييد" in one solid color. */
export function Wordmark({ onDark, className = "" }: { onDark?: boolean; className?: string }) {
  const { t } = useT();
  const theme = useTheme();
  onDark ??= theme === "dark";
  const color = onDark ? "text-[#f8fafc]" : "text-[#0f172a]";
  return <span className={`font-extrabold tracking-tight ${color} ${className}`}>{t("app.name")}</span>;
}

/** Icon + name, side by side. */
export function Logo({ size = 32, onDark, className = "" }: { size?: number; onDark?: boolean; className?: string }) {
  const { t } = useT();
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} aria-label={t("app.name")}>
      <LogoMark size={size} />
      <Wordmark onDark={onDark} />
    </span>
  );
}
