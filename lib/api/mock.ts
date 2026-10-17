import { isForwardMove, STAFF_STATUSES } from "../status";
import { ApiError } from "./errors";
import type { Api } from "./http";
import type {
  CityRate,
  CreatePackageRequest,
  CreateUserRequest,
  LoginRequest,
  LoginResponse,
  ManagedUser,
  Package,
  PoBox,
  Shipment,
  ShipmentStatus,
  UpdateUserRequest,
} from "./types";

// Fake backend (NEXT_PUBLIC_USE_MOCK=true). Same functions and data shapes as the real API
// (see /docs), and it enforces the same business rules, so the UI shows the same errors.
// Data lives in memory: a full page reload resets it.

export const MOCK_LOGIN = { phone: "07700000000", password: "staff123" };

type MockUser = ManagedUser & { password: string };

const ago = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

const users: MockUser[] = [
  { id: 1, name: "Warehouse Staff", phone: MOCK_LOGIN.phone, role: "staff", password: MOCK_LOGIN.password, is_active: true, created_at: ago(40) },
  { id: 2, name: "Ali Hassan", phone: "07701111111", role: "customer", password: "customer123", is_active: true, created_at: ago(30) },
  { id: 3, name: "Sara Kareem", phone: "07702222222", role: "customer", password: "customer123", is_active: true, created_at: ago(25) },
  { id: 4, name: "Mustafa Driver", phone: "07703333333", role: "driver", password: "driver123", is_active: true, created_at: ago(20) },
  { id: 5, name: "Hussein Driver", phone: "07704444444", role: "driver", password: "driver123", is_active: true, created_at: ago(18) },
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
  ship(102, 3, "Basra", "Al-Ashar, Building 3", 1.1, "requested", 0),
  ship(103, 6, "Erbil", "100m Street, Villa 22", 5.0, "requested", 1),
  ship(104, 2, "Baghdad", "Al-Karrada, St 62", 3.2, "packing", 2),
  ship(105, 3, "Basra", "Al-Jazair St, House 41", 0.8, "shipped", 4),
  ship(106, 6, "Najaf", "Al-Kufa Rd, House 9", 4.5, "arrived_in_iraq", 6),
  ship(107, 2, "Baghdad", "Zayouna, St 5, House 18", 1.9, "arrived_in_iraq", 8),
  ship(108, 3, "Basra", "Al-Tuwaisa, House 3", 2.0, "out_for_delivery", 8, 4),
  ship(109, 6, "Erbil", "Ainkawa, House 77", 6.3, "delivered", 12, 5),
];

const wait = <T>(value: T, ms = 600) => new Promise<T>((r) => setTimeout(() => r(structuredClone(value)), ms));
const fail = (status: number, message: string) =>
  new Promise<never>((_, reject) => setTimeout(() => reject(new ApiError(status, message)), 600));

let nextPackageId = 1;

export const mockApi: Api = {
  login: ({ phone, password }: LoginRequest) => {
    const user = users.find((u) => u.phone === phone && u.password === password);
    if (!user) return fail(401, "Wrong phone number or password");
    if (!user.is_active) return fail(403, "This account is banned");
    return wait<LoginResponse>({ access_token: `mock-token-${user.id}`, token_type: "bearer", role: user.role });
  },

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

  listShipments: (status?: ShipmentStatus) => wait(shipments.filter((s) => !status || s.status === status)),

  // Business rule 5: status only moves forward, one step at a time.
  // Staff can only set packing / shipped / arrived_in_iraq; out_for_delivery comes from assigning a driver.
  updateShipmentStatus: (id: number, status: ShipmentStatus) => {
    const s = shipments.find((x) => x.id === id);
    if (!s) return fail(404, `Shipment #${id} not found`);
    if (status === "out_for_delivery") return fail(400, "Assign a driver instead: that sends the shipment out for delivery");
    if (!STAFF_STATUSES.includes(status) || !isForwardMove(s.status, status)) {
      return fail(400, `Cannot move from "${s.status}" to "${status}"`);
    }
    s.status = status;
    return wait(s);
  },

  // Assigning a driver sends an arrived shipment out for delivery.
  assignDriver: (id: number, driverId: number) => {
    const s = shipments.find((x) => x.id === id);
    const driver = users.find((u) => u.id === driverId && u.role === "driver");
    if (!s) return fail(404, `Shipment #${id} not found`);
    if (!driver || !driver.is_active) return fail(400, "This driver is not available");
    if (s.status !== "arrived_in_iraq") return fail(400, "Only shipments that arrived in Iraq can get a driver");
    s.driver_id = driver.id;
    s.status = "out_for_delivery";
    return wait(s);
  },

  listDrivers: () => wait(users.filter((u) => u.role === "driver" && u.is_active).map(withoutPassword)),

  getRates: () => wait(rates),

  updateRates: (list: CityRate[]) => {
    rates = list.map((c, i) => ({ ...c, id: c.id ?? 1000 + i }));
    return wait(rates);
  },

  getPublicRates: () => wait(rates),

  // ---------- Users ----------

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

  deleteUser: (id: number) => {
    const i = users.findIndex((u) => u.id === id);
    if (i < 0) return fail(404, `User #${id} not found`);
    users.splice(i, 1);
    return wait(undefined);
  },

  photoUrl: (url: string) => url,
};
