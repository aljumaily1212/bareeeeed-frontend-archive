export type Role = "customer" | "staff" | "driver";

export type ApiEnvelope<T> =
  | { success: true; data: T; message: string }
  | { success: false; message: string; code?: string; errors?: Record<string, unknown> };

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface User {
  id: number;
  name: string;
  phone: string;
  role: Role;
  zone?: string | null;
}

export interface LoginRequest {
  phone: string;
  password: string;
  role?: Role;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  role: Role;
  refresh_token?: string;
  expires_in?: number;
}

export type PackageStatus = "arrived" | "in_shipment";

export interface Package {
  id: number;
  po_box_number: string;
  weight_kg: number;
  size: string;
  photo_url: string;
  status: PackageStatus;
  arrived_at: string;
}

export interface PoBox {
  number: string;
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  customer_is_active: boolean;
  packages_waiting: number;
}

export interface CreatePackageRequest {
  po_box_number: string;
  weight_kg: number;
  size: string;
  photo: File;
}

export type ShipmentStatus =
  | "requested"
  | "packing"
  | "shipped"
  | "arrived_in_iraq"
  | "out_for_delivery"
  | "delivered";

export type PaymentMethod = "cash";

export type DeliveryShift = "morning" | "evening";

export interface ShiftSlot {
  booked: number;
  limit: number;
  available: boolean;
}

export interface DeliverySlotDay {
  date: string;
  morning: ShiftSlot;
  evening: ShiftSlot;
}

export interface Shipment {
  id: number;
  customer_id: number;
  package_ids: number[];
  city: string;
  zone?: string | null;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  total_weight_kg: number;
  price: number;
  status: ShipmentStatus;
  driver_id: number | null;
  created_at: string;
  customer_name?: string;
  failure_pending?: boolean;
  redelivery_needed?: boolean;
  extra_fees?: number;
  amount_due?: number;
  merged_from?: number[];
  packages?: { id: number; weight_kg: number; size: string; photo_url: string }[];
  box_weight_kg?: number | null;
  box_size?: string | null;
  current_warehouse?: string | null;
  payment_method?: PaymentMethod;
  delivery_date?: string | null;
  delivery_shift?: DeliveryShift | null;
  customer_phone?: string;
}

export interface WarehouseStats {
  id: string;
  morning_limit: number;
  evening_limit: number;
  in_warehouse: number;
  on_the_way: number;
}

export interface CityRate {
  id?: number;
  city: string;
  city_ar?: string;
  price_per_kg: number;
  delivery_fee: number;
}

export interface ManagedUser extends User {
  is_active: boolean;
  created_at: string;
  po_box_number?: string | null;
}

export interface CreateUserRequest {
  name: string;
  phone: string;
  password: string;
  role: "staff" | "driver";
  zone?: string | null;
}

export interface UpdateUserRequest {
  name?: string;
  phone?: string;
  role?: Role;
  is_active?: boolean;
  zone?: string | null;
}

export interface RegisterRequest {
  name: string;
  phone: string;
  password: string;
}

export interface RegisterResult {
  user: User;
  po_box_number: string;
}

export interface Address {
  name: string;
  po_box_number: string;
  street: string;
  city: string;
  state: string;
  zip_code: string;
  country?: string;
  full_address: string;
  photo_url?: string | null;
}

export interface Profile {
  id: number;
  name: string;
  phone: string;
  role: Role;
  photo_url: string | null;
  po_box_number: string | null;
}

export interface DeletionCheck {
  can_delete: boolean;
  packages_waiting: number;
  shipments_open: number;
}

export type FailReason = "not_home" | "wrong_address" | "refused" | "other";

export interface FailureRequest {
  id: number;
  shipment: Shipment;
  driver_id: number;
  driver_name?: string;
  reason: FailReason;
  note: string | null;
  requested_at: string;
}

export interface TimelineEntry {
  event:
    | "status_changed"
    | "delivery_failed"
    | "warehouse_transfer"
    | "delivery_scheduled"
    | "failure_requested"
    | "failure_rejected"
    | "redelivery_requested"
    | "shipments_merged";
  status: ShipmentStatus | null;
  reason: FailReason | null;
  note: string | null;
  at: string;
  warehouse?: string | null;
}

export interface MyShipment extends Shipment {
  delivery_code: string | null;
  timeline: TimelineEntry[];
  redelivery_fee?: number | null;
}

export interface ShippingRequest {
  package_ids: number[];
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  payment_method: PaymentMethod;
}

export interface Quote {
  city: string;
  weight_kg: number;
  price_per_kg: number;
  delivery_fee: number;
  price: number;
}
