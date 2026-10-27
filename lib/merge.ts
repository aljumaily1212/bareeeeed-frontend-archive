import type { Shipment, ShipmentStatus } from "./api/types";

// Merging shipments: several requests of the same customer to the same address become one shipment
// in one box, with a single home delivery fee. Only before it leaves the warehouse.

export const MERGEABLE_STATUSES: ShipmentStatus[] = ["requested", "packing"];

/** Shipments with the same key can be merged: same customer, same city, same address (spaces and case ignored). */
export function mergeKey(s: Shipment) {
  return [s.customer_id, s.city.trim().toLowerCase(), s.address.trim().toLowerCase().replace(/\s+/g, " ")].join("|");
}

/** True when these shipments (2 or more) can become one. */
export function canMerge(list: Shipment[]) {
  return list.length >= 2 && list.every((s) => MERGEABLE_STATUSES.includes(s.status) && mergeKey(s) === mergeKey(list[0]));
}
