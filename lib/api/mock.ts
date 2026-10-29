import { clearSession, getToken } from "../auth";
import { canMerge } from "../merge";
import { SHIFT_LIMIT } from "../schedule";
import { HUB_WAREHOUSE, WAREHOUSES, warehouseForCity } from "../warehouses";
import { zonesOf } from "../zones";
import { pinInCity } from "../geo";
import { isForwardMove, STAFF_STATUSES } from "../status";
import { ApiError } from "./errors";
import type { Api } from "./http";
import type {
  Address,
  CityRate,
  DeletionCheck,
  Profile,
  CreatePackageRequest,
  CreateUserRequest,
  DeliveryShift,
  DeliverySlotDay,
  FailReason,
  FailureRequest,
  LoginRequest,
  LoginResponse,
  ManagedUser,
  MyShipment,
  Package,
  PackageStatus,
  PoBox,
  Quote,
  RegisterRequest,
  Shipment,
  ShipmentStatus,
  ShippingRequest,
  TimelineEntry,
  UpdateUserRequest,
  WarehouseStats,
} from "./types";

// Fake backend (NEXT_PUBLIC_USE_MOCK=true). Same functions and data shapes as the real API
// (see /docs), and it enforces the same business rules, so the UI shows the same errors.
// Data lives in memory: a full page reload resets it.

export const MOCK_LOGIN = { phone: "07700000000", password: "staff123" };
/** Mock customer (Ali Hassan, PO box BRD-100001) for the customer area. */
export const MOCK_CUSTOMER_LOGIN = { phone: "07701111111", password: "customer123" };

type MockUser = ManagedUser & { password: string };

const ago = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

const users: MockUser[] = [
  { id: 1, name: "Warehouse Staff", phone: MOCK_LOGIN.phone, role: "staff", password: MOCK_LOGIN.password, is_active: true, created_at: ago(40) },
  { id: 2, name: "Ali Hassan", phone: "07701111111", role: "customer", password: "customer123", is_active: true, created_at: ago(30) },
  { id: 3, name: "Sara Kareem", phone: "07702222222", role: "customer", password: "customer123", is_active: true, created_at: ago(25) },
  { id: 4, name: "Mustafa Driver", phone: "07703333333", role: "driver", password: "driver123", is_active: true, created_at: ago(20), zone: "baghdad_karkh" },
  { id: 5, name: "Hussein Driver", phone: "07704444444", role: "driver", password: "driver123", is_active: true, created_at: ago(18), zone: "baghdad_rusafa" },
  { id: 8, name: "Ahmed Driver", phone: "07707777777", role: "driver", password: "driver123", is_active: true, created_at: ago(15), zone: "basra" },
  { id: 9, name: "Karim Driver", phone: "07709999990", role: "driver", password: "driver123", is_active: true, created_at: ago(14), zone: "najaf" },
  { id: 6, name: "Zahraa Ahmed", phone: "07705555555", role: "customer", password: "customer123", is_active: true, created_at: ago(12) },
  { id: 7, name: "Omar Saleh", phone: "07706666666", role: "customer", password: "customer123", is_active: false, created_at: ago(6) },
];

const withoutPassword = ({ password: _pw, ...u }: MockUser): ManagedUser => (void _pw, u);
let nextUserId = 100;

// PO box number → customer id (same number format as the real API).
const PO_BOXES: Record<string, number> = { "BRD-100001": 2, "BRD-100002": 3, "BRD-100003": 6, "BRD-100004": 7 };

const packages: Package[] = [];

let rates: CityRate[] = [
  { id: 1, city: "Baghdad", city_ar: "بغداد", price_per_kg: 8000, delivery_fee: 5000 },
  { id: 2, city: "Basra", city_ar: "البصرة", price_per_kg: 9000, delivery_fee: 7000 },
  { id: 3, city: "Erbil", city_ar: "أربيل", price_per_kg: 9000, delivery_fee: 7000 },
  { id: 4, city: "Najaf", city_ar: "النجف", price_per_kg: 9500, delivery_fee: 7000 },
];

/** Business rule 4: price = weight × city rate + home delivery fee (whole number). */
function quote(weight: number, city: string) {
  const r = rates.find((c) => c.city === city);
  return r ? Math.round(weight * r.price_per_kg + r.delivery_fee) : 0;
}

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

function ship(
  id: number,
  customerId: number,
  city: string,
  address: string,
  weight: number,
  status: ShipmentStatus,
  age: number,
  driverId: number | null = null,
): Shipment {
  const customer = users.find((u) => u.id === customerId);
  return {
    id,
    customer_id: customerId,
    customer_name: customer?.name,
    customer_phone: customer?.phone,
    package_ids: [id * 10 + 1],
    city,
    address,
    total_weight_kg: weight,
    price: quote(weight, city),
    status,
    driver_id: driverId,
    created_at: daysAgo(age),
  };
}

const shipments: Shipment[] = [
  ship(101, 2, "Baghdad", "Al-Mansour, St 14, House 7", 2.4, "requested", 0),
  ship(112, 2, "Baghdad", "Al-Mansour, St 14, House 7", 1.6, "requested", 0),
  ship(102, 3, "Basra", "Al-Ashar, Building 3", 1.1, "requested", 0),
  ship(103, 6, "Erbil", "100m Street, Villa 22", 5.0, "requested", 1),
  ship(104, 2, "Baghdad", "Al-Karrada, St 62", 3.2, "packing", 2),
  ship(105, 3, "Basra", "Al-Jazair St, House 41", 0.8, "shipped", 4),
  ship(106, 6, "Najaf", "Al-Kufa Rd, House 9", 4.5, "arrived_in_iraq", 6),
  ship(107, 2, "Baghdad", "Zayouna, St 5, House 18", 1.9, "arrived_in_iraq", 8),
  ship(108, 3, "Basra", "Al-Tuwaisa, House 3", 2.0, "out_for_delivery", 8, 4),
  ship(109, 6, "Erbil", "Ainkawa, House 77", 6.3, "delivered", 12, 5),
  ship(110, 2, "Baghdad", "Al-Adhamiya, St 9, House 30", 1.4, "out_for_delivery", 9, 5),
  ship(111, 3, "Baghdad", "Al-Jadriya, St 3, House 12", 2.2, "arrived_in_iraq", 7),
];

// Shipments that already left the warehouse were packed in one box.
shipments
  .filter((s) => ["shipped", "arrived_in_iraq", "out_for_delivery", "delivered"].includes(s.status))
  .forEach((s) => Object.assign(s, { box_weight_kg: Math.round((s.total_weight_kg + 0.4) * 10) / 10, box_size: "40x30x20 cm" }));

// Cities with one zone get it right away (like the API). Baghdad shipments in Iraq got Karkh or Rusafa from staff
// (alternating); #111 still needs one. All are cash.
const IN_IRAQ: ShipmentStatus[] = ["arrived_in_iraq", "out_for_delivery", "delivered"];

// Every shipment lands in the Baghdad warehouse; #106 was already moved to Najaf. When were they moved (for tracking).
const transfers = new Map<number, string>([[106, new Date(Date.now() - 3 * 3_600_000).toISOString()]]);
shipments
  .filter((s) => IN_IRAQ.includes(s.status))
  .forEach((s) => (s.current_warehouse = s.id === 106 || s.status !== "arrived_in_iraq" ? (warehouseForCity(s.city)?.id ?? HUB_WAREHOUSE) : HUB_WAREHOUSE));
shipments.forEach((s, i) =>
  Object.assign(s, {
    zone: zonesOf(s.city).length === 1 ? zonesOf(s.city)[0].id : IN_IRAQ.includes(s.status) && s.id !== 111 ? zonesOf(s.city)[i % 2]?.id : null,
    payment_method: "cash",
  }),
);

// A driver who can't deliver asks staff to mark it failed; only staff confirm (confirmed → back to arrived_in_iraq).
// `id` is the delivery's id, like the real API.
const failureRequests: { id: number; shipment_id: number; driver_id: number; reason: FailReason; note: string | null; requested_at: string }[] = [
  { id: 501, shipment_id: 108, driver_id: 4, reason: "not_home", note: "Called twice, no answer", requested_at: new Date(Date.now() - 40 * 60_000).toISOString() },
  { id: 502, shipment_id: 110, driver_id: 5, reason: "wrong_address", note: "No house 30 on this street", requested_at: new Date(Date.now() - 15 * 60_000).toISOString() },
];
/** Confirmed failed attempts per shipment, for the customer's tracking timeline. */
const failedAttempts = new Map<number, { reason: FailReason; note: string | null; at: string }[]>([
  [107, [{ reason: "not_home", note: null, at: new Date(Date.now() - 20 * 3_600_000).toISOString() }]],
]);
shipments.find((s) => s.id === 107)!.redelivery_needed = true;

// ---------- Scheduled delivery ----------
// Each warehouse has its own limits; the next 7 days can be booked. Other customers' bookings are made up
// so some shifts look busy (tomorrow morning is full).

const isoDay = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const BOOKING_DAYS = 7;
const OTHERS_BOOKED: [number, number][] = [[50, 72], [31, 100], [18, 45], [9, 20], [4, 12], [0, 6], [0, 0]];

function deliverySlots(city: string): DeliverySlotDay[] {
  return Array.from({ length: BOOKING_DAYS }, (_, i) => {
    const date = isoDay(i + 1);
    const slot = (shift: DeliveryShift, others: number) => {
      const ours = shipments.filter((s) => s.city === city && s.delivery_date === date && s.delivery_shift === shift).length;
      const booked = Math.min(SHIFT_LIMIT[shift], others + ours);
      return { booked, limit: SHIFT_LIMIT[shift], available: booked < SHIFT_LIMIT[shift] };
    };
    return { date, morning: slot("morning", OTHERS_BOOKED[i][0]), evening: slot("evening", OTHERS_BOOKED[i][1]) };
  });
}

/** A delivery time can be picked once the shipment is in the warehouse of its own city. */
function canSchedule(s: Shipment) {
  return s.status === "arrived_in_iraq" && !s.redelivery_needed && s.current_warehouse === warehouseForCity(s.city)?.id;
}

function pickSlot(s: Shipment, date: string, shift: DeliveryShift) {
  if (!canSchedule(s)) return "A delivery time can be chosen once the shipment is in its city's warehouse";
  const day = deliverySlots(s.city).find((d) => d.date === date);
  if (!day) return "Choose one of the next 7 days";
  const already = s.delivery_date === date && s.delivery_shift === shift;
  if (!already && !day[shift].available) return "This shift is full. Please choose another time.";
  s.delivery_date = date;
  s.delivery_shift = shift;
  return null;
}

// Shipments already in Iraq get a time, except #106 (the customer still has to pick one).
Object.assign(shipments.find((s) => s.id === 108)!, { delivery_date: isoDay(0), delivery_shift: "evening" });
Object.assign(shipments.find((s) => s.id === 110)!, { delivery_date: isoDay(0), delivery_shift: "morning" });
Object.assign(shipments.find((s) => s.id === 111)!, { delivery_date: isoDay(1), delivery_shift: "evening" });

/** Another delivery attempt costs the city's home delivery fee again. */
const redeliveryFee = (city: string) => rates.find((r) => r.city === city)?.delivery_fee ?? 0;
/** What the API adds to every shipment: the amount the driver collects, and whether a failure waits for staff. */
const withFailure = (s: Shipment): Shipment => ({
  ...s,
  merged_from: s.merged_from ?? [],
  packages: packages.filter((p) => s.package_ids.includes(p.id)).map(({ id, weight_kg, size, photo_url }) => ({ id, weight_kg, size, photo_url })),
  amount_due: s.price + (s.extra_fees ?? 0),
  failure_pending: failureRequests.some((r) => r.shipment_id === s.id),
});

const wait = <T>(value: T, ms = 600) => new Promise<T>((r) => setTimeout(() => r(structuredClone(value)), ms));
const fail = (status: number, message: string, retryAfter?: number, code?: string) =>
  new Promise<never>((_, reject) => setTimeout(() => reject(new ApiError(status, message, undefined, retryAfter, code)), 600));

// Like the real API: 5 wrong passwords for a phone → 429 for a minute (Retry-After in seconds).
const LOCK_AFTER = 5;
const LOCK_MS = 60_000;
const wrongTries = new Map<string, { count: number; until: number }>();

/** Like a 401 from the real API: the token is no longer valid, so the session is cleared (the page sends you to login). */
const loggedOut = () => {
  clearSession();
  return fail(401, "Please log in again");
};

// ---------- Customer data (same shapes as /me/* on the real API) ----------

// A simple box picture so mock packages have a photo.
const BOX_PHOTO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#eef2ff"/><path d="M60 24 L92 40 L60 56 L28 40 Z" fill="#c7d2fe"/><path d="M28 40 L60 56 L60 96 L28 80 Z" fill="#a5b4fc"/><path d="M92 40 L92 80 L60 96 L60 56 Z" fill="#818cf8"/></svg>`,
  );

const boxOf = (customerId: number) => Object.keys(PO_BOXES).find((n) => PO_BOXES[n] === customerId) ?? null;

// Every shipment holds one package; customer 2 (Ali, BRD-100001) also has two packages waiting in the warehouse.
for (const s of shipments) {
  const box = boxOf(s.customer_id);
  if (!box) continue;
  packages.push({
    id: s.package_ids[0],
    po_box_number: box,
    weight_kg: s.total_weight_kg,
    size: "30x20x10 cm",
    photo_url: BOX_PHOTO,
    status: "in_shipment",
    arrived_at: daysAgo(14),
  });
}
packages.push(
  { id: 1, po_box_number: "BRD-100001", weight_kg: 1.2, size: "25x15x10 cm", photo_url: BOX_PHOTO, status: "arrived", arrived_at: daysAgo(1) },
  { id: 2, po_box_number: "BRD-100001", weight_kg: 3.4, size: "40x30x20 cm", photo_url: BOX_PHOTO, status: "arrived", arrived_at: daysAgo(3) },
);

let nextPackageId = 3;
let nextShipmentId = 200;
let nextBox = 100005;
/** Customers' profile pictures, by user id (kept in memory like the rest of the mock). */
const profilePhotos = new Map<number, string>();

/** The logged-in customer, from the mock token "mock-token-<id>". */
function me() {
  const id = Number(getToken()?.replace("mock-token-", ""));
  return users.find((u) => u.id === id && u.role === "customer") ?? null;
}

/** Tracking history: one "status_changed" step per status reached so far, an hour apart. */
function timeline(s: Shipment): TimelineEntry[] {
  const flow: ShipmentStatus[] = ["requested", "packing", "shipped", "arrived_in_iraq", "out_for_delivery", "delivered"];
  const start = new Date(s.created_at).getTime();
  const fails = failedAttempts.get(s.id) ?? [];
  // After a failed delivery the history goes up to "out for delivery", then the failure, then what came after.
  const reached = fails.length ? "out_for_delivery" : s.status;
  const list: TimelineEntry[] = flow.slice(0, flow.indexOf(reached) + 1).map((status, i) => ({
    event: "status_changed",
    status,
    reason: null,
    note: null,
    at: new Date(start + i * 3_600_000).toISOString(),
  }));
  const moved = transfers.get(s.id);
  if (moved && s.current_warehouse && s.current_warehouse !== HUB_WAREHOUSE) {
    const i = list.findIndex((e) => e.status === "arrived_in_iraq");
    if (i >= 0) list.splice(i + 1, 0, { event: "warehouse_transfer", status: null, reason: null, note: null, at: moved, warehouse: s.current_warehouse });
  }
  for (const f of fails) list.push({ event: "delivery_failed", status: null, reason: f.reason, note: f.note, at: f.at });
  if (fails.length) {
    const after = flow.slice(flow.indexOf("arrived_in_iraq"), flow.indexOf(s.status) + 1);
    for (const status of after) list.push({ event: "status_changed", status, reason: null, note: null, at: new Date().toISOString() });
  }
  return list;
}

const asMine = (s: Shipment): MyShipment => ({
  ...withFailure(s),
  delivery_code: s.status === "out_for_delivery" ? "4821" : null,
  timeline: timeline(s),
  redelivery_fee: s.redelivery_needed ? redeliveryFee(s.city) : null,
});

export const mockApi: Api = {
  login: ({ phone, password }: LoginRequest) => {
    const lock = wrongTries.get(phone);
    if (lock && lock.until > Date.now()) {
      return fail(429, "Too many wrong passwords", Math.ceil((lock.until - Date.now()) / 1000), "too_many_login_attempts");
    }
    const user = users.find((u) => u.phone === phone && u.password === password);
    if (!user) {
      const count = (lock && lock.until <= Date.now() && lock.until > 0 ? 0 : (lock?.count ?? 0)) + 1;
      wrongTries.set(phone, { count, until: count >= LOCK_AFTER ? Date.now() + LOCK_MS : 0 });
      return fail(401, "Wrong phone number or password", undefined, "wrong_login");
    }
    wrongTries.delete(phone);
    if (!user.is_active) return fail(403, "This account is banned");
    return wait<LoginResponse>({
      access_token: `mock-token-${user.id}`,
      refresh_token: `mock-refresh-${user.id}`,
      token_type: "bearer",
      role: user.role,
    });
  },

  logout: () => wait(undefined, 200),

  lookupPoBox: (input: string) => {
    const number = input.trim().toUpperCase();
    const customer = users.find((u) => u.id === PO_BOXES[number]);
    if (!customer) return fail(404, `PO box ${input} does not exist`);
    return wait<PoBox>({
      number,
      customer_id: customer.id,
      customer_name: customer.name,
      customer_phone: customer.phone,
      customer_is_active: customer.is_active,
      packages_waiting: packages.filter((p) => p.po_box_number === number && p.status === "arrived").length,
    });
  },

  // Business rule 2: a package can only be registered to an existing PO box.
  createPackage: (body: CreatePackageRequest) => {
    const number = body.po_box_number.trim().toUpperCase();
    if (!(number in PO_BOXES)) return fail(400, `PO box ${body.po_box_number} does not exist`);
    const pkg: Package = {
      id: nextPackageId++,
      po_box_number: number,
      weight_kg: body.weight_kg,
      size: body.size,
      photo_url: URL.createObjectURL(body.photo),
      status: "arrived",
      arrived_at: new Date().toISOString(),
    };
    packages.push(pkg);
    return wait(pkg, 900);
  },

  listShipments: (status?: ShipmentStatus) => wait(shipments.filter((s) => !status || s.status === status).map(withFailure)),

  // Business rule 5: status only moves forward, one step at a time.
  // Staff can only set packing / shipped / arrived_in_iraq; out_for_delivery comes from assigning a driver.
  updateShipmentStatus: (id: number, status: ShipmentStatus) => {
    const s = shipments.find((x) => x.id === id);
    if (!s) return fail(404, `Shipment #${id} not found`);
    if (status === "out_for_delivery") return fail(400, "Assign a driver instead: that sends the shipment out for delivery");
    if (!STAFF_STATUSES.includes(status) || !isForwardMove(s.status, status)) {
      return fail(400, `Cannot move from "${s.status}" to "${status}"`);
    }
    if (status === "shipped" && !s.box_size) {
      // One package: the server uses it as the box. Several: staff record the new box first.
      const only = s.package_ids.length === 1 ? packages.find((p) => p.id === s.package_ids[0]) : null;
      if (!only) return fail(400, "Record the box before shipping");
      s.box_weight_kg = only.weight_kg;
      s.box_size = only.size;
    }
    s.status = status;
    if (status === "arrived_in_iraq") s.current_warehouse = HUB_WAREHOUSE; // everything lands in Baghdad first
    return wait(withFailure(s));
  },

  // Baghdad warehouse → the warehouse of the shipment's own city.
  transferShipment: (id: number) => {
    const s = shipments.find((x) => x.id === id);
    if (!s) return fail(404, `Shipment #${id} not found`);
    if (s.status !== "arrived_in_iraq" || s.current_warehouse !== HUB_WAREHOUSE) {
      return fail(400, "Only shipments in the Baghdad warehouse can be moved to another warehouse");
    }
    const warehouse = warehouseForCity(s.city)?.id;
    if (!warehouse || warehouse === HUB_WAREHOUSE) return fail(400, "Shipments for Baghdad are already in their warehouse");
    s.current_warehouse = warehouse;
    s.driver_id = null;
    transfers.set(s.id, new Date().toISOString());
    return wait(withFailure(s));
  },

  // Assigning a driver sends an arrived shipment out for delivery.
  setShipmentZone: (id: number, zone: string) => {
    const s = shipments.find((x) => x.id === id);
    if (!s) return fail(404, `Shipment #${id} not found`);
    if (!zonesOf(s.city).some((z) => z.id === zone)) return fail(400, "This zone is not in the shipment's city");
    s.zone = zone;
    s.driver_id = s.status === "arrived_in_iraq" ? null : s.driver_id;
    return wait(withFailure(s));
  },

  // The first shipment stays and takes the others' packages; the price is worked out again with ONE delivery fee.
  mergeShipments: (ids: number[]) => {
    const list = ids.map((id) => shipments.find((s) => s.id === id));
    if (list.some((s) => !s)) return fail(404, "Shipment not found");
    const chosen = list as Shipment[];
    if (!canMerge(chosen)) return fail(400, "Only shipments of the same customer, to the same address, still in the warehouse can be merged");
    const [target, ...others] = chosen;
    target.package_ids = [...target.package_ids, ...others.flatMap((s) => s.package_ids)];
    target.total_weight_kg = Math.round(chosen.reduce((sum, s) => sum + s.total_weight_kg, 0) * 100) / 100;
    target.price = quote(target.total_weight_kg, target.city);
    target.status = chosen.some((s) => s.status === "packing") ? "packing" : "requested";
    target.box_weight_kg = null; // a new box: it has to be recorded again
    target.box_size = null;
    target.merged_from = [...(target.merged_from ?? []), ...others.flatMap((s) => [s.id, ...(s.merged_from ?? [])])];
    for (const s of others) shipments.splice(shipments.indexOf(s), 1);
    return wait(withFailure(target), 800);
  },

  packShipment: (id: number, box: { box_weight_kg: number; box_size: string }) => {
    const s = shipments.find((x) => x.id === id);
    if (!s) return fail(404, `Shipment #${id} not found`);
    if (s.status !== "packing") return fail(400, "Only a shipment being packed can get its box");
    s.box_weight_kg = box.box_weight_kg;
    s.box_size = box.box_size;
    return wait(withFailure(s));
  },

  assignDriver: (id: number, driverId: number) => {
    const s = shipments.find((x) => x.id === id);
    const driver = users.find((u) => u.id === driverId && u.role === "driver");
    if (!s) return fail(404, `Shipment #${id} not found`);
    if (!driver || !driver.is_active) return fail(400, "This driver is not available");
    if (!s.zone) return fail(400, "Put the shipment in a zone first", undefined, "zone_not_set");
    if (driver.zone !== s.zone) return fail(400, "This driver works in another zone");
    if (s.status !== "arrived_in_iraq") return fail(400, "Only shipments that arrived in Iraq can get a driver");
    if (s.redelivery_needed) return fail(400, "The customer hasn't asked for another delivery yet");
    if (!s.delivery_date || !s.delivery_shift) return fail(400, "The customer hasn't chosen a delivery time yet");
    s.driver_id = driver.id;
    s.status = "out_for_delivery";
    return wait(withFailure(s));
  },

  setDeliverySlot: (id: number, date: string, shift: DeliveryShift) => {
    const s = shipments.find((x) => x.id === id);
    if (!s) return fail(404, `Shipment #${id} not found`);
    const error = pickSlot(s, date, shift);
    return error ? fail(400, error) : wait(withFailure(s), 700);
  },

  listWarehouses: () =>
    wait<WarehouseStats[]>(
      WAREHOUSES.map((w) => {
        const arrived = shipments.filter((s) => s.status === "arrived_in_iraq");
        return {
          id: w.id,
          morning_limit: SHIFT_LIMIT.morning,
          evening_limit: SHIFT_LIMIT.evening,
          in_warehouse: arrived.filter((s) => s.current_warehouse === w.id).length,
          on_the_way:
            w.id === HUB_WAREHOUSE ? 0 : arrived.filter((s) => s.current_warehouse === HUB_WAREHOUSE && warehouseForCity(s.city)?.id === w.id).length,
        };
      }),
    ),

  listDrivers: () => wait(users.filter((u) => u.role === "driver" && u.is_active).map(withoutPassword)),

  listFailureRequests: () =>
    wait<FailureRequest[]>(
      failureRequests.map((r) => ({
        id: r.id,
        shipment: withFailure(shipments.find((s) => s.id === r.shipment_id)!),
        driver_id: r.driver_id,
        driver_name: users.find((u) => u.id === r.driver_id)?.name,
        reason: r.reason,
        note: r.note,
        requested_at: r.requested_at,
      })),
    ),

  confirmFailure: (id: number) => {
    const i = failureRequests.findIndex((r) => r.id === id);
    const s = shipments.find((x) => x.id === failureRequests[i]?.shipment_id);
    if (i < 0 || !s) return fail(404, "No failed delivery request for this delivery");
    const [r] = failureRequests.splice(i, 1);
    failedAttempts.set(s.id, [...(failedAttempts.get(s.id) ?? []), { reason: r.reason, note: r.note, at: new Date().toISOString() }]);
    s.status = "arrived_in_iraq";
    s.driver_id = null;
    s.delivery_date = null; // the customer picks a new time
    s.delivery_shift = null;
    s.redelivery_needed = true; // now the customer decides whether to pay for another delivery
    return wait(undefined);
  },

  rejectFailure: (id: number) => {
    const i = failureRequests.findIndex((r) => r.id === id);
    if (i < 0) return fail(404, "No failed delivery request for this delivery");
    failureRequests.splice(i, 1);
    return wait(undefined);
  },

  getRates: () => wait(rates),

  updateRates: (list: CityRate[]) => {
    // Like the API: the Arabic name (city_ar) comes from the server, not from the form.
    rates = list.map((c, i) => ({ ...rates.find((r) => r.city === c.city), ...c, id: c.id ?? 1000 + i }));
    return wait(rates);
  },

  getPublicRates: () => wait(rates),

  // ---------- Users ----------

  listPackages: () => wait([...packages].sort((a, b) => b.arrived_at.localeCompare(a.arrived_at))),

  listUsers: () =>
    wait(
      users.map((u) => ({
        ...withoutPassword(u),
        po_box_number: Object.keys(PO_BOXES).find((n) => PO_BOXES[n] === u.id) ?? null,
      })),
    ),

  createUser: (body: CreateUserRequest) => {
    if (users.some((u) => u.phone === body.phone)) return fail(400, "Phone number is already used");
    const user: MockUser = { id: nextUserId++, ...body, is_active: true, created_at: new Date().toISOString() };
    users.push(user);
    return wait(withoutPassword(user));
  },

  updateUser: (id: number, body: UpdateUserRequest) => {
    const user = users.find((u) => u.id === id);
    if (!user) return fail(404, `User #${id} not found`);
    if (body.phone && users.some((u) => u.phone === body.phone && u.id !== id)) {
      return fail(400, "Phone number is already used");
    }
    Object.assign(user, body);
    return wait(withoutPassword(user));
  },

  resetUserPassword: (id: number, password: string) => {
    const user = users.find((u) => u.id === id);
    if (!user) return fail(404, `User #${id} not found`);
    user.password = password;
    return wait(undefined);
  },

  // Only a package still in the warehouse can be deleted (not one already in a shipment).
  deletePackage: (id: number) => {
    const i = packages.findIndex((p) => p.id === id);
    if (i < 0) return fail(404, `Package #${id} not found`);
    if (packages[i].status !== "arrived") return fail(400, "This package is already in a shipment");
    packages.splice(i, 1);
    return wait(undefined);
  },

  deleteUser: (id: number) => {
    const i = users.findIndex((u) => u.id === id);
    if (i < 0) return fail(404, `User #${id} not found`);
    users.splice(i, 1);
    return wait(undefined);
  },

  // ---------- Customer ----------

  register: (body: RegisterRequest) => {
    if (users.some((u) => u.phone === body.phone)) return fail(400, "Phone number is already used");
    const user: MockUser = { id: nextUserId++, ...body, role: "customer", is_active: true, created_at: new Date().toISOString() };
    users.push(user);
    const box = `BRD-${nextBox++}`;
    PO_BOXES[box] = user.id;
    return wait({ user: { id: user.id, name: user.name, phone: user.phone, role: user.role }, po_box_number: box });
  },

  myAddress: () => {
    const user = me();
    const box = user && boxOf(user.id);
    if (!user || !box) return loggedOut();
    return wait<Address>({
      name: user.name,
      po_box_number: box,
      street: `4120 Commerce Blvd, Suite ${box}`,
      city: "Wilmington",
      state: "DE",
      zip_code: "19801",
      country: "USA",
      photo_url: profilePhotos.get(user.id) ?? null,
      full_address: `${user.name}\n4120 Commerce Blvd, Suite ${box}\nWilmington, DE 19801, USA`,
    });
  },

  setMyPhoto: (photo: File) => {
    const user = me();
    if (!user) return loggedOut();
    const url = URL.createObjectURL(photo);
    profilePhotos.set(user.id, url);
    return wait(url, 700);
  },

  removeMyPhoto: () => {
    const user = me();
    if (!user) return loggedOut();
    profilePhotos.delete(user.id);
    return wait(undefined);
  },

  myProfile: () => {
    const id = Number(getToken()?.replace("mock-token-", ""));
    const user = users.find((u) => u.id === id);
    if (!user) return loggedOut();
    return wait<Profile>(
      {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        photo_url: profilePhotos.get(user.id) ?? null,
        po_box_number: boxOf(user.id),
      },
      300,
    );
  },

  deletionCheck: () => {
    const user = me();
    const box = user && boxOf(user.id);
    if (!user || !box) return loggedOut();
    const packages_waiting = packages.filter((p) => p.po_box_number === box && p.status === "arrived").length;
    const shipments_open = shipments.filter((s) => s.customer_id === user.id && s.status !== "delivered").length;
    return wait<DeletionCheck>({ can_delete: !packages_waiting && !shipments_open, packages_waiting, shipments_open });
  },

  // Deleting your own account: the password must match, and nothing of yours may still be with us.
  deleteMyAccount: (password: string) => {
    const user = me();
    const box = user && boxOf(user.id);
    if (!user || !box) return loggedOut();
    if (user.password !== password) return fail(400, "Wrong password");
    if (
      packages.some((p) => p.po_box_number === box && p.status === "arrived") ||
      shipments.some((s) => s.customer_id === user.id && s.status !== "delivered")
    ) {
      return fail(409, "You still have open orders", undefined, "account_has_open_orders");
    }
    users.splice(users.indexOf(user), 1);
    delete PO_BOXES[box];
    profilePhotos.delete(user.id);
    return wait(undefined, 900);
  },

  // Pausing: logging in again turns the account back on (the mock only checks the password).
  deactivateMyAccount: (password: string) => {
    const user = me();
    if (!user) return loggedOut();
    if (user.password !== password) return fail(400, "Wrong password");
    return wait(undefined, 700);
  },

  myPackages: (status?: PackageStatus) => {
    const box = boxOf(me()?.id ?? -1);
    const mine = packages.filter((p) => p.po_box_number === box && (!status || p.status === status));
    return wait([...mine].sort((a, b) => b.arrived_at.localeCompare(a.arrived_at)));
  },

  myShipments: () => {
    const id = me()?.id;
    const mine = shipments.filter((s) => s.customer_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return wait(mine.map(asMine));
  },

  getDeliverySlots: (city: string) => wait(deliverySlots(city)),

  scheduleDelivery: (shipmentId: number, date: string, shift: DeliveryShift) => {
    const user = me();
    if (!user) return loggedOut();
    const s = shipments.find((x) => x.id === shipmentId && x.customer_id === user.id);
    if (!s) return fail(404, "Shipment not found");
    const error = pickSlot(s, date, shift);
    return error ? fail(400, error) : wait(withFailure(s), 700);
  },

  requestRedelivery: (shipmentId: number) => {
    const user = me();
    if (!user) return loggedOut();
    const s = shipments.find((x) => x.id === shipmentId && x.customer_id === user.id);
    if (!s) return fail(404, "Shipment not found");
    if (!s.redelivery_needed) return fail(400, "This shipment doesn't need another delivery");
    s.extra_fees = (s.extra_fees ?? 0) + redeliveryFee(s.city);
    s.redelivery_needed = false;
    s.delivery_date = null; // the customer picks a new time for the new attempt
    s.delivery_shift = null;
    return wait(withFailure(s), 800);
  },

  // Business rule 3: only the customer's own arrived packages. The server calculates the price.
  requestShipping: (body: ShippingRequest) => {
    const user = me();
    const box = user && boxOf(user.id);
    if (!user || !box) return loggedOut();
    const chosen = packages.filter((p) => body.package_ids.includes(p.id));
    if (chosen.length !== body.package_ids.length || chosen.some((p) => p.po_box_number !== box)) {
      return fail(404, "Package not found");
    }
    if (chosen.some((p) => p.status !== "arrived")) return fail(400, "This package is already in a shipment");
    if (!rates.some((r) => r.city === body.city)) return fail(400, "We don't deliver to this city yet");
    if (body.payment_method !== "cash") return fail(400, "Only cash on delivery is available for now");
    if (body.latitude == null || body.longitude == null) return fail(422, "Drop a pin on the map for the delivery address");
    if (!pinInCity(body, body.city)) return fail(400, "The pin is outside the chosen city", undefined, "pin_outside_city");
    const weight = Math.round(chosen.reduce((sum, p) => sum + p.weight_kg, 0) * 100) / 100;
    const s: Shipment = {
      id: nextShipmentId++,
      customer_id: user.id,
      customer_name: user.name,
      customer_phone: user.phone,
      package_ids: chosen.map((p) => p.id),
      city: body.city,
      // Baghdad: west of the Tigris is Karkh, east is Rusafa (roughly: the river runs near 44.39° E here).
      zone: zonesOf(body.city).length === 1 ? zonesOf(body.city)[0].id : body.longitude < 44.39 ? "baghdad_karkh" : "baghdad_rusafa",
      address: body.address,
      latitude: body.latitude,
      longitude: body.longitude,
      payment_method: "cash",
      total_weight_kg: weight,
      price: quote(weight, body.city),
      status: "requested",
      driver_id: null,
      created_at: new Date().toISOString(),
    };
    shipments.push(s);
    chosen.forEach((p) => (p.status = "in_shipment"));
    return wait(withFailure(s), 900);
  },

  quote: (weight: number, city: string) => {
    const r = rates.find((c) => c.city === city);
    if (!r) return fail(400, "We don't deliver to this city yet");
    if (!(weight > 0) || weight > 500) return fail(422, "Weight must be between 0 and 500 kg");
    return wait<Quote>({ city, weight_kg: weight, price_per_kg: r.price_per_kg, delivery_fee: r.delivery_fee, price: quote(weight, city) });
  },

  photoUrl: (url: string) => url,
};
