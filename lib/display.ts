import type { Shipment, User } from "./api/types";
import type { TFunction } from "./i18n";

// Small helpers for showing API data. The API doesn't send names on a shipment yet,
// so we fall back to the id (customer) or look the name up in the drivers list (driver).

export function customerName(s: Shipment, t: TFunction) {
  return s.customer_name ?? t("common.customer", { id: s.customer_id });
}

export function driverName(driverId: number | null, drivers: User[]) {
  if (driverId == null) return null;
  return drivers.find((d) => d.id === driverId)?.name ?? `#${driverId}`;
}
