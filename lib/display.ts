import type { CityRate, Shipment, ShipmentStatus, User } from "./api/types";
import type { Locale, TFunction } from "./i18n";
import { warehouseForCity, warehouseName } from "./warehouses";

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

/**
 * A shipment's status in words. "Arrived in Iraq" names the warehouse of the shipment's city
 * ("Arrived at Baghdad warehouse"); without a city (or a warehouse there) it stays general.
 */
export function statusLabel(status: ShipmentStatus, city: string | null | undefined, t: TFunction, locale: Locale) {
  const warehouse = status === "arrived_in_iraq" && city ? warehouseForCity(city) : null;
  return warehouse ? t("status.arrivedAt", { warehouse: warehouseName(warehouse, locale) }) : t(`status.${status}`);
}
