import type { Shipment, ShipmentStatus } from "./api/types";

export const MERGEABLE_STATUSES: ShipmentStatus[] = ["requested", "packing"];

export function mergeKey(s: Shipment) {
  return [s.customer_id, s.city.trim().toLowerCase(), s.address.trim().toLowerCase().replace(/\s+/g, " ")].join("|");
}

export function canMerge(list: Shipment[]) {
  return list.length >= 2 && list.every((s) => MERGEABLE_STATUSES.includes(s.status) && mergeKey(s) === mergeKey(list[0]));
}
