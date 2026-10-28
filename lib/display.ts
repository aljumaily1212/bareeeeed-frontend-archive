import type { CityRate, Shipment, ShipmentStatus, User } from "./api/types";
import type { Locale, TFunction } from "./i18n";
import { HUB_WAREHOUSE, WAREHOUSES, warehouseForCity, warehouseName } from "./warehouses";

// Small helpers for showing API data. Shipments from the staff endpoints carry the customer's
// name; if it's missing we fall back to the id. Drivers are looked up in the drivers list.

/** What the driver collects: the price plus any re-delivery fees (the API's amount_due). */
export function amountDue(s: Shipment) {
  return s.amount_due || s.price + (s.extra_fees ?? 0);
}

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
 * A shipment's status in words. "Arrived in Iraq" names the warehouse that holds it: Baghdad first,
 * then a city warehouse if staff moved it ("Arrived at Basra warehouse"). `short` is for small badges ("At Basra warehouse").
 * With the shipment's `city` (customer pages), a shipment still in Baghdad for another city is "On the way to Basra warehouse".
 */
export function statusLabel(
  status: ShipmentStatus,
  warehouseId: string | null | undefined,
  t: TFunction,
  locale: Locale,
  short = false,
  city?: string,
) {
  if (status !== "arrived_in_iraq") return t(`status.${status}`);
  const warehouse = WAREHOUSES.find((w) => w.id === (warehouseId ?? HUB_WAREHOUSE));
  if (!warehouse) return t(`status.${status}`);
  const target = city ? warehouseForCity(city) : null;
  if (warehouse.id === HUB_WAREHOUSE && target && target.id !== HUB_WAREHOUSE) {
    return t(short ? "status.onTheWayShort" : "status.onTheWay", { warehouse: warehouseName(target, locale) });
  }
  return t(short ? "status.atWarehouse" : "status.arrivedAt", { warehouse: warehouseName(warehouse, locale) });
}
