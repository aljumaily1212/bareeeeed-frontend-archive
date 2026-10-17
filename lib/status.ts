import type { ShipmentStatus } from "./api/types";

/** Business rule 5: status only moves forward, in this order. */
export const STATUS_FLOW: ShipmentStatus[] = [
  "requested",
  "packing",
  "shipped",
  "arrived_in_iraq",
  "out_for_delivery",
  "delivered",
];

/** The statuses staff set by hand (PATCH /shipments/{id}/status). Out for delivery comes from assigning a driver. */
export const STAFF_STATUSES: ShipmentStatus[] = ["packing", "shipped", "arrived_in_iraq"];

export const STATUS_COLOR: Record<ShipmentStatus, string> = {
  requested: "bg-slate-100 text-slate-700",
  packing: "bg-amber-100 text-amber-800",
  shipped: "bg-sky-100 text-sky-800",
  arrived_in_iraq: "bg-brand-100 text-brand-800",
  out_for_delivery: "bg-fuchsia-100 text-fuchsia-800",
  delivered: "bg-emerald-100 text-emerald-800",
};

export function nextStatus(status: ShipmentStatus): ShipmentStatus | null {
  const i = STATUS_FLOW.indexOf(status);
  return i >= 0 && i < STATUS_FLOW.length - 1 ? STATUS_FLOW[i + 1] : null;
}

/** The next status staff can set with a button, or null (arrived → assign a driver; out for delivery → the driver). */
export function nextStaffStatus(status: ShipmentStatus): ShipmentStatus | null {
  const to = nextStatus(status);
  return to && STAFF_STATUSES.includes(to) ? to : null;
}

export function isForwardMove(from: ShipmentStatus, to: ShipmentStatus) {
  return STATUS_FLOW.indexOf(to) === STATUS_FLOW.indexOf(from) + 1;
}
