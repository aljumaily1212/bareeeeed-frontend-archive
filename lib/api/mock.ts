import { isForwardMove } from "../status";
import { ApiError } from "./errors";
import type { Api } from "./http";
import type {
  CreatePackageRequest,
  LoginRequest,
  LoginResponse,
  Package,
  Paginated,
  PoBox,
  Rates,
  Shipment,
  ShipmentStatus,
  User,
} from "./types";

// Fake backend used until the real API is on staging (NEXT_PUBLIC_USE_MOCK=true).
// Same functions and data shapes as ./http.ts, and it enforces the same business rules,
// so the UI shows the same errors. Data lives in memory: a full page reload resets it.

export const MOCK_LOGIN = { phone: "07700000000", password: "staff123" };

const users: (User & { password: string })[] = [
  { id: 1, name: "Warehouse Staff", phone: MOCK_LOGIN.phone, role: "staff", password: MOCK_LOGIN.password },
  { id: 2, name: "Ali Hassan", phone: "07701111111", role: "customer", password: "customer123" },
  { id: 3, name: "Sara Kareem", phone: "07702222222", role: "customer", password: "customer123" },
  { id: 4, name: "Mustafa Driver", phone: "07703333333", role: "driver", password: "driver123" },
  { id: 5, name: "Hussein Driver", phone: "07704444444", role: "driver", password: "driver123" },
  { id: 6, name: "Zahraa Ahmed", phone: "07705555555", role: "customer", password: "customer123" },
];

const withoutPassword = ({ password: _pw, ...u }: User & { password: string }): User => (void _pw, u);

const poBoxes: PoBox[] = [
  { id: 1, number: "BR-10001", customer_id: 2, customer_name: "Ali Hassan" },
  { id: 2, number: "BR-10002", customer_id: 3, customer_name: "Sara Kareem" },
  { id: 3, number: "BR-10003", customer_id: 6, customer_name: "Zahraa Ahmed" },
];

const packages: Package[] = [];

let rates: Rates = {
  cities: [
    { id: 1, city: "Baghdad", price_per_kg: 9 },
    { id: 2, city: "Basra", price_per_kg: 10 },
    { id: 3, city: "Erbil", price_per_kg: 10 },
    { id: 4, city: "Najaf", price_per_kg: 10.5 },
  ],
  delivery_fee: 5,
};

/** Business rule 4: price = weight × city rate + home delivery fee. */
function quote(weight: number, city: string) {
  const rate = rates.cities.find((c) => c.city === city)?.price_per_kg ?? 0;
  return Math.round((weight * rate + rates.delivery_fee) * 100) / 100;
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
  return {
    id,
    customer_id: customerId,
    customer_name: users.find((u) => u.id === customerId)!.name,
    city,
    address,
    total_weight_kg: weight,
    price: quote(weight, city),
    status,
    created_at: daysAgo(age),
    package_ids: [id * 10 + 1],
    driver_id: driverId,
    driver_name: driverId ? users.find((u) => u.id === driverId)!.name : null,
  };
}

const shipments: Shipment[] = [
  ship(101, 2, "Baghdad", "Al-Mansour, St 14, House 7", 2.4, "requested", 0),
  ship(102, 3, "Basra", "Al-Ashar, Building 3", 1.1, "requested", 0),
  ship(103, 6, "Erbil", "100m Street, Villa 22", 5.0, "requested", 1),
  ship(104, 2, "Baghdad", "Al-Karrada, St 62", 3.2, "packing", 2),
  ship(105, 3, "Basra", "Al-Jazair St, House 41", 0.8, "shipped", 4),
  ship(106, 6, "Najaf", "Al-Kufa Rd, House 9", 4.5, "arrived_in_iraq", 6),
  ship(107, 2, "Baghdad", "Zayouna, St 5, House 18", 1.9, "out_for_delivery", 8),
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
    if (!user) return fail(401, "Wrong phone number or password.");
    return wait<LoginResponse>({
      access_token: `mock-token-${user.id}`,
      token_type: "bearer",
      role: user.role,
      user: withoutPassword(user),
    });
  },

  lookupPoBox: (number: string) => {
    const box = poBoxes.find((b) => b.number.toLowerCase() === number.trim().toLowerCase());
    return box ? wait(box) : fail(404, `No PO box with number "${number}".`);
  },

  // Business rule 2: a package can only be registered to an existing PO box.
  createPackage: (body: CreatePackageRequest) => {
    const box = poBoxes.find((b) => b.number.toLowerCase() === body.po_box_number.trim().toLowerCase());
    if (!box) return fail(400, `PO box "${body.po_box_number}" does not exist.`);
    const pkg: Package = {
      id: nextPackageId++,
      po_box_id: box.id,
      weight_kg: body.weight_kg,
      size: body.size,
      photo_path: URL.createObjectURL(body.photo),
      status: "arrived",
      arrived_at: new Date().toISOString(),
    };
    packages.push(pkg);
    return wait(pkg, 900);
  },

  listShipments: (status?: ShipmentStatus) => {
    const items = shipments.filter((s) => !status || s.status === status);
    return wait<Paginated<Shipment>>({ items, total: items.length, page: 1, size: items.length });
  },

  // Business rule 5: status only moves forward, one step at a time.
  updateShipmentStatus: (id: number, status: ShipmentStatus) => {
    const s = shipments.find((x) => x.id === id);
    if (!s) return fail(404, `Shipment #${id} not found.`);
    if (!isForwardMove(s.status, status)) return fail(400, `Cannot move from "${s.status}" to "${status}".`);
    s.status = status;
    return wait(s);
  },

  assignDriver: (id: number, driverId: number) => {
    const s = shipments.find((x) => x.id === id);
    const driver = users.find((u) => u.id === driverId && u.role === "driver");
    if (!s) return fail(404, `Shipment #${id} not found.`);
    if (!driver) return fail(400, "That user is not a driver.");
    if (s.status !== "out_for_delivery") return fail(400, "Only shipments out for delivery can get a driver.");
    s.driver_id = driver.id;
    s.driver_name = driver.name;
    return wait(s);
  },

  listDrivers: () => wait(users.filter((u) => u.role === "driver").map(withoutPassword)),

  getRates: () => wait(rates),

  getPublicRates: () => wait(rates),

  updateRates: (body: Rates) => {
    rates = { ...body, cities: body.cities.map((c, i) => ({ ...c, id: c.id ?? 1000 + i })) };
    return wait(rates);
  },

  photoUrl: (path: string) => path,
};
