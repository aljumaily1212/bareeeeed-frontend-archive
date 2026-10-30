import type { DeliveryShift } from "./api/types";
import type { Locale, TFunction } from "./i18n";

export const SHIFTS: DeliveryShift[] = ["morning", "evening"];
export const SHIFT_LIMIT: Record<DeliveryShift, number> = { morning: 50, evening: 100 };

export function dayLabel(date: string, locale: Locale) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale === "ar" ? "ar-IQ-u-nu-latn" : "en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export function slotLabel(date: string | null | undefined, shift: DeliveryShift | null | undefined, t: TFunction, locale: Locale) {
  if (!date || !shift) return null;
  return `${dayLabel(date, locale)} · ${t(`schedule.${shift}`)}`;
}

export function slotKey(date: string | null | undefined, shift: DeliveryShift | null | undefined) {
  return date && shift ? `${date}-${SHIFTS.indexOf(shift)}` : "9999";
}
