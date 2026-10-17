import type { CityRate, Shipment, User } from "./api/types";
import type { Locale, TFunction } from "./i18n";

// Small helpers for showing API data. Shipments from the staff endpoints carry the customer's
// name; if it's missing we fall back to the id. Drivers are looked up in the drivers list.

export function customerName(s: Shipment, t: TFunction) {
  return s.customer_name ?? t("common.customer", { id: s.customer_id });
}

export function driverName(driverId: number | null, drivers: User[]) {
  if (driverId == null) return null;
  return drivers.find((d) => d.id === driverId)?.name ?? `#${driverId}`;
}

/** City name in the site's language (the API sends city_ar next to the English name). */
export function cityName(rate: CityRate, locale: Locale) {
  return locale === "ar" && rate.city_ar ? rate.city_ar : rate.city;
}
