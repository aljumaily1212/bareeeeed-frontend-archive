import { API_URL } from "../config";
import { http } from "./axios";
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

// The real API. Token, envelope and errors are handled by the interceptors in ./axios.ts.

export const httpApi = {
  login: (body: LoginRequest) => http.post<LoginResponse>("/auth/login", body).then((r) => r.data),

  lookupPoBox: (number: string) =>
    http.get<PoBox>(`/po-boxes/${encodeURIComponent(number)}`).then((r) => r.data),

  createPackage: (body: CreatePackageRequest) => {
    const form = new FormData();
    form.set("po_box_number", body.po_box_number);
    form.set("weight_kg", String(body.weight_kg));
    form.set("size", body.size);
    form.set("photo", body.photo);
    return http.post<Package>("/packages", form).then((r) => r.data);
  },

  listShipments: (status?: ShipmentStatus) =>
    http.get<Paginated<Shipment>>("/shipments", { params: status ? { status } : {} }).then((r) => r.data),

  updateShipmentStatus: (id: number, status: ShipmentStatus) =>
    http.patch<Shipment>(`/shipments/${id}/status`, { status }).then((r) => r.data),

  assignDriver: (id: number, driverId: number) =>
    http.post<Shipment>(`/shipments/${id}/driver`, { driver_id: driverId }).then((r) => r.data),

  /** TODO(backend): a list of drivers is not in the draft contract yet. */
  listDrivers: () => http.get<User[]>("/users", { params: { role: "driver" } }).then((r) => r.data),

  getRates: () => http.get<Rates>("/rates").then((r) => r.data),

  /** Public (no login) rates for the landing page calculator. TODO(backend): not in the draft contract yet. */
  getPublicRates: () => http.get<Rates>("/public/rates").then((r) => r.data),

  updateRates: (body: Rates) => http.put<Rates>("/rates", body).then((r) => r.data),

  /** Turns a photo_path from the API into a URL the browser can show. */
  photoUrl: (path: string) => (/^(https?:|blob:|data:)/.test(path) ? path : `${API_URL}${path}`),
};

export type Api = typeof httpApi;
