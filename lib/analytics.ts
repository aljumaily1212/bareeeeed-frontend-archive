import type { ManagedUser, Package, Shipment, ShipmentStatus } from "./api/types";
import { STATUS_FLOW } from "./status";

// Numbers for the analytics page, worked out from the lists the API already gives us
// (GET /shipments, /packages, /users). No extra endpoint needed.

export type Period = 7 | 30 | 90 | "all";

const DAY = 86_400_000;

/** Start of the period (midnight, `days - 1` days ago), or null for "all". */
export function periodStart(period: Period, now = Date.now()): number | null {
  if (period === "all") return null;
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime() - (period - 1) * DAY;
}

export const inPeriod = (iso: string, start: number | null) => start === null || new Date(iso).getTime() >= start;

export interface Summary {
  revenue: number;
  shipments: number;
  avgPrice: number;
  weightKg: number;
  delivered: number;
  /** Share of the period's shipments that reached "delivered" (0–100). */
  deliveredRate: number;
  /** Packages in the warehouse right now (not in a shipment yet) — not tied to the period. */
  waitingPackages: number;
  packagesArrived: number;
}

export function summarize(shipments: Shipment[], packages: Package[], start: number | null): Summary {
  const list = shipments.filter((s) => inPeriod(s.created_at, start));
  const revenue = list.reduce((sum, s) => sum + s.price, 0);
  const delivered = list.filter((s) => s.status === "delivered").length;
  return {
    revenue,
    shipments: list.length,
    avgPrice: list.length ? Math.round(revenue / list.length) : 0,
    weightKg: Math.round(list.reduce((sum, s) => sum + s.total_weight_kg, 0) * 10) / 10,
    delivered,
    deliveredRate: list.length ? Math.round((delivered / list.length) * 100) : 0,
    waitingPackages: packages.filter((p) => p.status === "arrived").length,
    packagesArrived: packages.filter((p) => inPeriod(p.arrived_at, start)).length,
  };
}

export interface Bucket {
  /** Start of the day or week (ms). */
  start: number;
  /** Day buckets for 7/30 days, week buckets for longer ranges. */
  unit: "day" | "week";
  count: number;
  revenue: number;
}

/** Shipments created per day (or per week for 90 days / all), oldest first, empty buckets included. */
export function shipmentsOverTime(shipments: Shipment[], period: Period, now = Date.now()): Bucket[] {
  const unit: Bucket["unit"] = period === 7 || period === 30 ? "day" : "week";
  const size = unit === "day" ? DAY : 7 * DAY;
  const times = shipments.map((s) => new Date(s.created_at).getTime());
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const end = today.getTime() + DAY; // end of today
  const first = periodStart(period, now) ?? (times.length ? Math.min(...times) : today.getTime());
  const count = Math.max(1, Math.ceil((end - first) / size));
  const buckets: Bucket[] = Array.from({ length: count }, (_, i) => ({ start: end - (count - i) * size, unit, count: 0, revenue: 0 }));
  shipments.forEach((s, i) => {
    const idx = Math.floor((times[i] - (end - count * size)) / size);
    if (idx >= 0 && idx < count) {
      buckets[idx].count++;
      buckets[idx].revenue += s.price;
    }
  });
  return buckets;
}

/** How many of the period's shipments are in each status, in the forward order. */
export function byStatus(shipments: Shipment[], start: number | null): { status: ShipmentStatus; count: number }[] {
  const list = shipments.filter((s) => inPeriod(s.created_at, start));
  return STATUS_FLOW.map((status) => ({ status, count: list.filter((s) => s.status === status).length }));
}

/** Shipments and revenue per destination city, highest revenue first. */
export function byCity(shipments: Shipment[], start: number | null) {
  const map = new Map<string, { city: string; count: number; revenue: number; weightKg: number }>();
  for (const s of shipments) {
    if (!inPeriod(s.created_at, start)) continue;
    const row = map.get(s.city) ?? { city: s.city, count: 0, revenue: 0, weightKg: 0 };
    row.count++;
    row.revenue += s.price;
    row.weightKg += s.total_weight_kg;
    map.set(s.city, row);
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue);
}

/** Customers with the most spent in the period (top `n`). */
export function topCustomers(shipments: Shipment[], start: number | null, n = 5) {
  const map = new Map<number, { id: number; name?: string; phone?: string; count: number; revenue: number }>();
  for (const s of shipments) {
    if (!inPeriod(s.created_at, start)) continue;
    const row = map.get(s.customer_id) ?? { id: s.customer_id, name: s.customer_name, phone: s.customer_phone, count: 0, revenue: 0 };
    row.count++;
    row.revenue += s.price;
    map.set(s.customer_id, row);
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue || b.count - a.count).slice(0, n);
}

/** Accounts by role, and how many are banned. */
export function userCounts(users: ManagedUser[]) {
  return {
    customers: users.filter((u) => u.role === "customer").length,
    staff: users.filter((u) => u.role === "staff").length,
    drivers: users.filter((u) => u.role === "driver").length,
    banned: users.filter((u) => !u.is_active).length,
  };
}
