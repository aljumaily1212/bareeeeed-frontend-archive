import type { CityRate, Shipment, ShipmentStatus, User } from "./api/types";
import type { Locale, TFunction } from "./i18n";
import { HUB_WAREHOUSE, WAREHOUSES, warehouseForCity, warehouseName } from "./warehouses";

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

export function cityName(rate: CityRate, locale: Locale) {
  return locale === "ar" && rate.city_ar ? rate.city_ar : rate.city;
}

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
