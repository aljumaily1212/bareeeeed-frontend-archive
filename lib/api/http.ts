import { API_URL } from "../config";
import { getRefreshToken } from "../auth";
import { http } from "./axios";
import { ApiError } from "./errors";
import type {
  CityRate,
  CreatePackageRequest,
  CreateUserRequest,
  Address,
  DeletionCheck,
  DeliveryShift,
  DeliverySlotDay,
  FailReason,
  FailureRequest,
  ManagedUser,
  MyShipment,
  UpdateUserRequest,
  WarehouseStats,
  LoginRequest,
  LoginResponse,
  Package,
  PackageStatus,
  Paginated,
  PoBox,
  Quote,
  RegisterRequest,
  RegisterResult,
  Shipment,
  ShipmentStatus,
  ShippingRequest,
  User,
} from "./types";

// The real API. Token, envelope and errors are handled by the interceptors in ./axios.ts.

const PAGE_SIZE = 100; // the API's maximum

/** Lists like GET /shipments and GET /users come one page at a time; this fetches every page and returns one list. */
async function allPages<T>(url: string, params: Record<string, string> = {}): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const { data } = await http.get<Paginated<T>>(url, { params: { ...params, page, page_size: PAGE_SIZE } });
    items.push(...data.items);
    if (items.length >= data.total || data.items.length === 0) return items;
  }
}

// ---------- From the API's shapes to the ones the pages use ----------

/** The API names warehouses by city ("Baghdad"); the site uses lowercase ids ("baghdad", lib/warehouses.ts). */
function norm<T extends Shipment>(s: T): T {
  return { ...s, current_warehouse: s.current_warehouse?.toLowerCase() ?? null };
}

/** GET /delivery-slots gives one row per day and shift; the pages want one row per day. */
type SlotOut = { date: string; shift: DeliveryShift; limit: number; booked: number; available: boolean };
function slotDays(rows: SlotOut[]): DeliverySlotDay[] {
  const days = new Map<string, DeliverySlotDay>();
  const empty = { booked: 0, limit: 0, available: false };
  for (const r of rows) {
    const day = days.get(r.date) ?? { date: r.date, morning: empty, evening: empty };
    day[r.shift] = { booked: r.booked, limit: r.limit, available: r.available };
    days.set(r.date, day);
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** GET /deliveries/failure-requests gives the delivery (with the driver); the page shows it as a shipment. */
type FailureOut = {
  id: number;
  shipment_id: number;
  customer_name: string;
  customer_phone: string;
  city: string;
  zone: string | null;
  address: string;
  amount_to_collect: number;
  delivery_date: string | null;
  delivery_shift: DeliveryShift | null;
  failure_requested_at: string | null;
  assigned_at: string;
  fail_reason: FailReason | null;
  fail_note: string | null;
  driver_id: number;
  driver_name: string;
};
const failureRequest = (d: FailureOut): FailureRequest => ({
  id: d.id,
  shipment: {
    id: d.shipment_id,
    customer_id: 0,
    customer_name: d.customer_name,
    customer_phone: d.customer_phone,
    package_ids: [],
    city: d.city,
    zone: d.zone,
    address: d.address,
    total_weight_kg: 0,
    price: d.amount_to_collect,
    amount_due: d.amount_to_collect,
    status: "out_for_delivery",
    driver_id: d.driver_id,
    created_at: d.assigned_at,
    delivery_date: d.delivery_date,
    delivery_shift: d.delivery_shift,
  },
  driver_id: d.driver_id,
  driver_name: d.driver_name,
  reason: d.fail_reason ?? "other",
  note: d.fail_note,
  requested_at: d.failure_requested_at ?? d.assigned_at,
});

/** The customer's profile (GET /me): only the photo is used, next to the US address. */
type Profile = { photo_url: string | null };

export const httpApi = {
  /**
   * Log in without a role first. `role` is only sent when the API asks for it (409 choose_account: one phone with
   * two accounts). Sending it every time would turn a customer on the staff login into "wrong password" (401) and
   * count towards the lock after 5 tries, instead of telling them to use the customer login.
   */
  login: ({ role, ...body }: LoginRequest) =>
    http
      .post<LoginResponse>("/auth/login", body)
      .catch((err: unknown) => {
        if (role && err instanceof ApiError && err.status === 409) return http.post<LoginResponse>("/auth/login", { ...body, role });
        throw err;
      })
      .then((r) => r.data),

  /** Ends the session on the server too (its refresh token stops working). Never fails: logging out goes on anyway. */
  logout: () => {
    const refresh_token = getRefreshToken();
    if (!refresh_token) return Promise.resolve();
    return http.post<null>("/auth/logout", { refresh_token }).then(
      () => undefined,
      () => undefined,
    );
  },

  /** Who owns a PO box. 404 when the number doesn't exist. */
  lookupPoBox: (number: string) => http.get<PoBox>(`/po-boxes/${encodeURIComponent(number)}`).then((r) => r.data),

  // Business rule 2 is checked by the API: an unknown PO box is refused with a clear message.
  createPackage: (body: CreatePackageRequest) => {
    const form = new FormData();
    form.set("po_box_number", body.po_box_number);
    form.set("weight_kg", String(body.weight_kg));
    form.set("size", body.size);
    form.set("photo", body.photo);
    return http.post<Package>("/packages", form).then((r) => r.data);
  },

  listShipments: (status?: ShipmentStatus) =>
    allPages<Shipment>("/shipments", status ? { status } : {}).then((list) => list.map(norm)),

  updateShipmentStatus: (id: number, status: ShipmentStatus) =>
    http.patch<Shipment>(`/shipments/${id}/status`, { status }).then((r) => norm(r.data)),

  /** Staff put the shipment in a zone of its city; then only that zone's drivers can take it. */
  setShipmentZone: (id: number, zone: string) =>
    http.patch<Shipment>(`/shipments/${id}/zone`, { zone }).then((r) => norm(r.data)),

  /** From the Baghdad warehouse to the warehouse of the shipment's own city (Erbil, Najaf, Basra). */
  transferShipment: (id: number) => http.post<Shipment>(`/shipments/${id}/transfer`).then((r) => norm(r.data)),

  /** Merge shipments of the same customer and address into one (one box, one delivery fee). The first id is kept. */
  mergeShipments: (ids: number[]) =>
    http.post<Shipment>("/shipments/merge", { shipment_ids: ids }).then((r) => norm(r.data)),

  /** One box per shipment: staff record the packed box before it can be shipped. */
  packShipment: (id: number, box: { box_weight_kg: number; box_size: string }) =>
    http.put<Shipment>(`/shipments/${id}/box`, { weight_kg: box.box_weight_kg, size: box.box_size }).then((r) => norm(r.data)),

  assignDriver: (id: number, driverId: number) =>
    http.post<Shipment>(`/shipments/${id}/driver`, { driver_id: driverId }).then((r) => norm(r.data)),

  /** Staff pick or change the delivery time for a customer (for example over the phone). */
  setDeliverySlot: (id: number, date: string, shift: DeliveryShift) =>
    http.put<Shipment>(`/shipments/${id}/delivery-slot`, { date, shift }).then((r) => norm(r.data)),

  /** The four warehouses with their shift limits, what is in each one, and what is on the way to it. */
  listWarehouses: () =>
    http
      .get<(Omit<WarehouseStats, "id"> & { city: string })[]>("/warehouses")
      .then((r) => r.data.map(({ city, ...w }): WarehouseStats => ({ id: city.toLowerCase(), ...w }))),

  /** Active drivers with their zone. */
  listDrivers: () => http.get<User[]>("/users/drivers").then((r) => r.data),

  /** Drivers' "couldn't deliver" requests waiting for staff, oldest first. */
  listFailureRequests: () =>
    http.get<FailureOut[]>("/deliveries/failure-requests").then((r) => r.data.map(failureRequest)),

  /** Staff agree: the delivery failed, the shipment goes back to arrived_in_iraq. `id` is the delivery's id. */
  confirmFailure: (id: number) => http.post<null>(`/deliveries/${id}/failure/confirm`, {}).then(() => undefined),

  /** Staff say no: it goes back to the same driver as a normal delivery. */
  rejectFailure: (id: number) => http.post<null>(`/deliveries/${id}/failure/reject`, {}).then(() => undefined),

  getRates: () => http.get<CityRate[]>("/rates").then((r) => r.data),

  /** Sends the full list of cities; the API replaces the old one. */
  updateRates: (rates: CityRate[]) =>
    http
      .put<CityRate[]>("/rates", {
        rates: rates.map(({ city, price_per_kg, delivery_fee }) => ({ city, price_per_kg, delivery_fee })),
      })
      .then((r) => r.data),

  /** Rates for the landing page calculator. GET /rates is public (no login needed); only PUT needs staff. */
  getPublicRates: () => http.get<CityRate[]>("/rates").then((r) => r.data),

  // ---------- Users (staff only) ----------

  listUsers: () => allPages<ManagedUser>("/users"),

  /** Every package in the warehouse system (staff), newest first. Used by the analytics page. */
  listPackages: () => allPages<Package>("/packages"),

  /** POST /users exists. The API returns the user without is_active/created_at, so we fill them in. */
  createUser: (body: CreateUserRequest) =>
    http
      .post<User>("/users", body)
      .then((r): ManagedUser => ({ is_active: true, created_at: new Date().toISOString(), ...r.data })),

  /** Edit, and ban/unban with is_active. */
  updateUser: (id: number, body: UpdateUserRequest) => http.patch<ManagedUser>(`/users/${id}`, body).then((r) => r.data),

  resetUserPassword: (id: number, password: string) =>
    http.put<null>(`/users/${id}/password`, { password }).then(() => undefined),

  deleteUser: (id: number) => http.delete<null>(`/users/${id}`).then(() => undefined),

  /** A package registered by mistake (staff). Only while it is still in the warehouse (arrived). */
  deletePackage: (id: number) => http.delete<null>(`/packages/${id}`).then(() => undefined),

  // ---------- Customer (same endpoints as the mobile app) ----------

  /** Creates a customer account (public). The customer gets their own PO box number. */
  register: (body: RegisterRequest) => http.post<RegisterResult>("/auth/register", body).then((r) => r.data),

  /** The US address, with the profile photo from GET /me. */
  myAddress: () =>
    Promise.all([http.get<Address>("/me/address"), http.get<Profile>("/me")]).then(([a, me]): Address => ({
      ...a.data,
      photo_url: me.data.photo_url,
    })),

  /** Newest first. status=arrived → the ones that can still be shipped. */
  myPackages: (status?: PackageStatus) =>
    http.get<Package[]>("/me/packages", { params: status ? { status } : {} }).then((r) => r.data),

  /**
   * Each shipment with its tracking timeline and (while out for delivery) the delivery code.
   * Another delivery costs the city's delivery fee again, so it is taken from the rates.
   */
  myShipments: () =>
    Promise.all([http.get<MyShipment[]>("/me/shipments"), http.get<CityRate[]>("/rates")]).then(([s, rates]): MyShipment[] =>
      s.data.map((x) => ({ ...norm(x), redelivery_fee: rates.data.find((r) => r.city === x.city)?.delivery_fee })),
    ),

  /** The next 7 days of one warehouse (its city, e.g. "Basra") with how full each shift is. */
  getDeliverySlots: (city: string) =>
    http.get<SlotOut[]>("/delivery-slots", { params: { warehouse: city } }).then((r) => slotDays(r.data)),

  /** The customer picks the day and shift, once the shipment is in its city's warehouse. Full shifts are refused. */
  scheduleDelivery: (shipmentId: number, date: string, shift: DeliveryShift) =>
    http.put<Shipment>(`/me/shipments/${shipmentId}/delivery-slot`, { date, shift }).then((r) => norm(r.data)),

  /** After a failed delivery: the customer asks for another one (same address); the city's delivery fee is added. */
  requestRedelivery: (shipmentId: number) =>
    http.post<Shipment>(`/me/shipments/${shipmentId}/redelivery`, {}).then((r) => norm(r.data)),

  /** Business rule 3: only the customer's own arrived packages. The server calculates the price. */
  requestShipping: (body: ShippingRequest) => http.post<Shipment>("/shipments", body).then((r) => r.data),

  /** PUT /me/photo (multipart, field "photo"): the customer's profile picture. Returns the new photo_url. */
  setMyPhoto: (photo: File) => {
    const form = new FormData();
    form.set("photo", photo);
    return http.put<Profile>("/me/photo", form).then((r) => r.data.photo_url ?? "");
  },

  removeMyPhoto: () => http.delete<null>("/me/photo").then(() => undefined),

  /** Can the account be deleted now? Not while packages wait in the warehouse or shipments are on the way. */
  deletionCheck: () => http.get<DeletionCheck>("/me/deletion-check").then((r) => r.data),

  /** DELETE /me: the customer deletes their own account. The password confirms it. */
  deleteMyAccount: (password: string) => http.delete<null>("/me", { data: { password } }).then(() => undefined),

  /** Pause the account instead: logged out everywhere; logging in again turns it back on. */
  deactivateMyAccount: (password: string) => http.post<null>("/me/deactivate", { password }).then(() => undefined),

  quote: (weight: number, city: string) =>
    http.get<Quote>("/shipping/quote", { params: { weight, city } }).then((r) => r.data),

  /** Turns photo_url from the API into a URL the browser can show (full URL or a path on the API). */
  photoUrl: (url: string) => (/^(https?:|blob:|data:)/.test(url) ? url : `${API_URL}${url}`),
};

export type Api = typeof httpApi;
