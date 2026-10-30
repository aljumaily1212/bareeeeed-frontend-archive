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
  Profile as ProfileOut,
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

const PAGE_SIZE = 100;

async function allPages<T>(url: string, params: Record<string, string> = {}): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const { data } = await http.get<Paginated<T>>(url, { params: { ...params, page, page_size: PAGE_SIZE } });
    items.push(...data.items);
    if (items.length >= data.total || data.items.length === 0) return items;
  }
}

function norm<T extends Shipment>(s: T): T {
  return { ...s, current_warehouse: s.current_warehouse?.toLowerCase() ?? null };
}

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

type Profile = { photo_url: string | null };

export const httpApi = {
  login: ({ role, ...body }: LoginRequest) =>
    http
      .post<LoginResponse>("/auth/login", body)
      .catch((err: unknown) => {
        if (role && err instanceof ApiError && err.status === 409) return http.post<LoginResponse>("/auth/login", { ...body, role });
        throw err;
      })
      .then((r) => r.data),

  logout: () => {
    const refresh_token = getRefreshToken();
    if (!refresh_token) return Promise.resolve();
    return http.post<null>("/auth/logout", { refresh_token }).then(
      () => undefined,
      () => undefined,
    );
  },

  lookupPoBox: (number: string) => http.get<PoBox>(`/po-boxes/${encodeURIComponent(number)}`).then((r) => r.data),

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

  setShipmentZone: (id: number, zone: string) =>
    http.patch<Shipment>(`/shipments/${id}/zone`, { zone }).then((r) => norm(r.data)),

  transferShipment: (id: number) => http.post<Shipment>(`/shipments/${id}/transfer`).then((r) => norm(r.data)),

  mergeShipments: (ids: number[]) =>
    http.post<Shipment>("/shipments/merge", { shipment_ids: ids }).then((r) => norm(r.data)),

  packShipment: (id: number, box: { box_weight_kg: number; box_size: string }) =>
    http.put<Shipment>(`/shipments/${id}/box`, { weight_kg: box.box_weight_kg, size: box.box_size }).then((r) => norm(r.data)),

  assignDriver: (id: number, driverId: number) =>
    http.post<Shipment>(`/shipments/${id}/driver`, { driver_id: driverId }).then((r) => norm(r.data)),

  setDeliverySlot: (id: number, date: string, shift: DeliveryShift) =>
    http.put<Shipment>(`/shipments/${id}/delivery-slot`, { date, shift }).then((r) => norm(r.data)),

  listWarehouses: () =>
    http
      .get<(Omit<WarehouseStats, "id"> & { city: string })[]>("/warehouses")
      .then((r) => r.data.map(({ city, ...w }): WarehouseStats => ({ id: city.toLowerCase(), ...w }))),

  listDrivers: () => http.get<User[]>("/users/drivers").then((r) => r.data),

  listFailureRequests: () =>
    http.get<FailureOut[]>("/deliveries/failure-requests").then((r) => r.data.map(failureRequest)),

  confirmFailure: (id: number) => http.post<null>(`/deliveries/${id}/failure/confirm`, {}).then(() => undefined),

  rejectFailure: (id: number) => http.post<null>(`/deliveries/${id}/failure/reject`, {}).then(() => undefined),

  getRates: () => http.get<CityRate[]>("/rates").then((r) => r.data),

  updateRates: (rates: CityRate[]) =>
    http
      .put<CityRate[]>("/rates", {
        rates: rates.map(({ city, price_per_kg, delivery_fee }) => ({ city, price_per_kg, delivery_fee })),
      })
      .then((r) => r.data),

  getPublicRates: () => http.get<CityRate[]>("/rates").then((r) => r.data),

  listUsers: () => allPages<ManagedUser>("/users"),

  listPackages: () => allPages<Package>("/packages"),

  createUser: (body: CreateUserRequest) =>
    http
      .post<User>("/users", body)
      .then((r): ManagedUser => ({ is_active: true, created_at: new Date().toISOString(), ...r.data })),

  updateUser: (id: number, body: UpdateUserRequest) => http.patch<ManagedUser>(`/users/${id}`, body).then((r) => r.data),

  resetUserPassword: (id: number, password: string) =>
    http.put<null>(`/users/${id}/password`, { password }).then(() => undefined),

  deleteUser: (id: number) => http.delete<null>(`/users/${id}`).then(() => undefined),

  deletePackage: (id: number) => http.delete<null>(`/packages/${id}`).then(() => undefined),

  register: (body: RegisterRequest) => http.post<RegisterResult>("/auth/register", body).then((r) => r.data),

  myAddress: () =>
    Promise.all([http.get<Address>("/me/address"), http.get<Profile>("/me")]).then(([a, me]): Address => ({
      ...a.data,
      photo_url: me.data.photo_url,
    })),

  myPackages: (status?: PackageStatus) =>
    http.get<Package[]>("/me/packages", { params: status ? { status } : {} }).then((r) => r.data),

  myShipments: () => http.get<MyShipment[]>("/me/shipments").then((r) => r.data.map(norm)),

  getDeliverySlots: (city: string) =>
    http.get<SlotOut[]>("/delivery-slots", { params: { warehouse: city } }).then((r) => slotDays(r.data)),

  scheduleDelivery: (shipmentId: number, date: string, shift: DeliveryShift) =>
    http.put<Shipment>(`/me/shipments/${shipmentId}/delivery-slot`, { date, shift }).then((r) => norm(r.data)),

  requestRedelivery: (shipmentId: number) =>
    http.post<Shipment>(`/me/shipments/${shipmentId}/redelivery`, {}).then((r) => norm(r.data)),

  requestShipping: (body: ShippingRequest) => http.post<Shipment>("/shipments", body).then((r) => r.data),

  setMyPhoto: (photo: File) => {
    const form = new FormData();
    form.set("photo", photo);
    return http.put<Profile>("/me/photo", form).then((r) => r.data.photo_url ?? "");
  },

  removeMyPhoto: () => http.delete<null>("/me/photo").then(() => undefined),

  myProfile: () => http.get<ProfileOut>("/me").then((r) => r.data),

  deletionCheck: () => http.get<DeletionCheck>("/me/deletion-check").then((r) => r.data),

  deleteMyAccount: (password: string) => http.delete<null>("/me", { data: { password } }).then(() => undefined),

  deactivateMyAccount: (password: string) => http.post<null>("/me/deactivate", { password }).then(() => undefined),

  quote: (weight: number, city: string) =>
    http.get<Quote>("/shipping/quote", { params: { weight, city } }).then((r) => r.data),

  photoUrl: (url: string) => (/^(https?:|blob:|data:)/.test(url) ? url : `${API_URL}${url}`),
};

export type Api = typeof httpApi;
