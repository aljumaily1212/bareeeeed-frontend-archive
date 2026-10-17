import { API_URL } from "../config";
import { http } from "./axios";
import type {
  CityRate,
  CreatePackageRequest,
  CreateUserRequest,
  ManagedUser,
  UpdateUserRequest,
  LoginRequest,
  LoginResponse,
  Package,
  Paginated,
  PoBox,
  Shipment,
  ShipmentStatus,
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

  assignDriver: (id: number, driverId: number) =>
    http.post<Shipment>(`/shipments/${id}/driver`, { driver_id: driverId }).then((r) => r.data),

  listDrivers: () => http.get<User[]>("/users/drivers").then((r) => r.data),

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

  /** Turns photo_url from the API into a URL the browser can show (full URL or a path on the API). */
  photoUrl: (url: string) => (/^(https?:|blob:|data:)/.test(url) ? url : `${API_URL}${url}`),
};

export type Api = typeof httpApi;
