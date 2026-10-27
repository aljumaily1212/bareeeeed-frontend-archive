import { API_URL } from "../config";
import { http } from "./axios";
import type {
  CityRate,
  CreatePackageRequest,
  CreateUserRequest,
  Address,
  DeliveryShift,
  DeliverySlotDay,
  FailureRequest,
  ManagedUser,
  MyShipment,
  UpdateUserRequest,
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

export const httpApi = {
  login: (body: LoginRequest) => http.post<LoginResponse>("/auth/login", body).then((r) => r.data),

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

  listShipments: (status?: ShipmentStatus) => allPages<Shipment>("/shipments", status ? { status } : {}),

  updateShipmentStatus: (id: number, status: ShipmentStatus) =>
    http.patch<Shipment>(`/shipments/${id}/status`, { status }).then((r) => r.data),

  /** Staff put the shipment in a zone of its city; then only that zone's drivers can take it. */
  setShipmentZone: (id: number, zone: string) => http.patch<Shipment>(`/shipments/${id}/zone`, { zone }).then((r) => r.data),

  /** From the Baghdad warehouse to a city warehouse (erbil, najaf, basra). Proposed endpoint. */
  transferShipment: (id: number, warehouse: string) =>
    http.post<Shipment>(`/shipments/${id}/transfer`, { warehouse }).then((r) => r.data),

  /** Merge shipments of the same customer and address into one (one box, one delivery fee). Returns the merged one. */
  mergeShipments: (ids: number[]) => http.post<Shipment>("/shipments/merge", { shipment_ids: ids }).then((r) => r.data),

  /** One box per shipment: staff record the packed box before it can be shipped. */
  packShipment: (id: number, box: { box_weight_kg: number; box_size: string }) =>
    http.put<Shipment>(`/shipments/${id}/box`, box).then((r) => r.data),

  assignDriver: (id: number, driverId: number) =>
    http.post<Shipment>(`/shipments/${id}/driver`, { driver_id: driverId }).then((r) => r.data),

  listDrivers: () => http.get<User[]>("/users/drivers").then((r) => r.data),

  /** Drivers' "couldn't deliver" requests waiting for staff (proposed endpoint). */
  listFailureRequests: () => http.get<FailureRequest[]>("/deliveries/failure-requests").then((r) => r.data),

  /** Staff agree: the delivery failed, the shipment goes back to arrived_in_iraq. */
  confirmFailure: (shipmentId: number) =>
    http.post<Shipment>(`/shipments/${shipmentId}/failure/confirm`).then((r) => r.data),

  /** Staff say no: the shipment stays out for delivery with the same driver. */
  rejectFailure: (shipmentId: number) =>
    http.post<Shipment>(`/shipments/${shipmentId}/failure/reject`).then((r) => r.data),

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

  myAddress: () => http.get<Address>("/me/address").then((r) => r.data),

  /** Newest first. status=arrived → the ones that can still be shipped. */
  myPackages: (status?: PackageStatus) =>
    http.get<Package[]>("/me/packages", { params: status ? { status } : {} }).then((r) => r.data),

  /** Each shipment with its tracking timeline and (while out for delivery) the delivery code. */
  myShipments: () => http.get<MyShipment[]>("/me/shipments").then((r) => r.data),

  /** The next days with how many deliveries each shift already has (customers and staff). */
  getDeliverySlots: () => http.get<DeliverySlotDay[]>("/delivery-slots").then((r) => r.data),

  /** The customer picks the delivery day and shift for a shipment that arrived in Iraq. Full shifts are refused. */
  scheduleDelivery: (shipmentId: number, date: string, shift: DeliveryShift) =>
    http.put<MyShipment>(`/me/shipments/${shipmentId}/schedule`, { date, shift }).then((r) => r.data),

  /** After a failed delivery: the customer asks for another one; the server adds the re-delivery fee to the price. */
  requestRedelivery: (shipmentId: number) =>
    http.post<MyShipment>(`/me/shipments/${shipmentId}/redeliver`).then((r) => r.data),

  /** Business rule 3: only the customer's own arrived packages. The server calculates the price. */
  requestShipping: (body: ShippingRequest) => http.post<Shipment>("/shipments", body).then((r) => r.data),

  /** PUT /me/photo (multipart, field "photo"): the customer's profile picture. Returns the new photo_url. */
  setMyPhoto: (photo: File) => {
    const form = new FormData();
    form.set("photo", photo);
    return http.put<{ photo_url: string }>("/me/photo", form).then((r) => r.data.photo_url);
  },

  removeMyPhoto: () => http.delete<null>("/me/photo").then(() => undefined),

  /** DELETE /me: the customer deletes their own account for good. The password confirms it. */
  deleteMyAccount: (password: string) => http.delete<null>("/me", { data: { password } }).then(() => undefined),

  quote: (weight: number, city: string) =>
    http.get<Quote>("/shipping/quote", { params: { weight, city } }).then((r) => r.data),

  /** Turns photo_url from the API into a URL the browser can show (full URL or a path on the API). */
  photoUrl: (url: string) => (/^(https?:|blob:|data:)/.test(url) ? url : `${API_URL}${url}`),
};

export type Api = typeof httpApi;
