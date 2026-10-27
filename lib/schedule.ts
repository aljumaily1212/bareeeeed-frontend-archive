import type { DeliveryShift } from "./api/types";
import type { Locale, TFunction } from "./i18n";

// Scheduled delivery: the customer picks a day and a shift. Before 4 PM a day takes at most 50 shipments,
// after 4 PM at most 100 (the server checks it too).

export const SHIFTS: DeliveryShift[] = ["morning", "evening"];
export const SHIFT_LIMIT: Record<DeliveryShift, number> = { morning: 50, evening: 100 };

/** "Tue 28 Oct" from "2026-10-28" (read as a local day, not UTC, so the date never shifts). */
export function dayLabel(date: string, locale: Locale) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale === "ar" ? "ar-IQ-u-nu-latn" : "en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/** "Tue 28 Oct · before 4 PM", or null when the customer hasn't picked yet. */
export function slotLabel(date: string | null | undefined, shift: DeliveryShift | null | undefined, t: TFunction, locale: Locale) {
  if (!date || !shift) return null;
  return `${dayLabel(date, locale)} · ${t(`schedule.${shift}`)}`;
}

/** Sort key so the earliest slot comes first (no slot goes last). */
export function slotKey(date: string | null | undefined, shift: DeliveryShift | null | undefined) {
  return date && shift ? `${date}-${SHIFTS.indexOf(shift)}` : "9999";
}
