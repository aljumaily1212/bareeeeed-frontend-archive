// Types for the Bareeeeed API contract (scope doc §8).
// Keep these in sync with the backend's /docs. If a field name changes there, change it here.

export type Role = "customer" | "staff" | "driver";

/** Every API response is wrapped in this envelope. */
export type ApiEnvelope<T> =
  | { success: true; data: T; message: string }
  | { success: false; message: string; errors?: Record<string, unknown> };

/** Long lists are paginated. TODO(backend): confirm the exact shape. */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export interface User {
  id: number;
  name: string;
  phone: string;
  role: Role;
}

// ---------- Auth ----------

export interface LoginRequest {
  phone: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: "bearer";
  role: Role;
  user: User;
}

// ---------- PO boxes & packages ----------

/** TODO(backend): GET /po-boxes/{number} is not in the draft contract yet — needed for "PO box lookup". */
export interface PoBox {
  id: number;
  number: string;
  customer_id: number;
  customer_name: string;
}

export type PackageSize = "small" | "medium" | "large";
export type PackageStatus = "arrived" | "in_shipment";

export interface Package {
  id: number;
  po_box_id: number;
  weight_kg: number;
  size: PackageSize;
  photo_path: string;
  status: PackageStatus;
  arrived_at: string;
}

/** Sent as multipart/form-data to POST /packages. */
export interface CreatePackageRequest {
  po_box_number: string;
  weight_kg: number;
  size: PackageSize;
  photo: File;
}

// ---------- Shipments ----------

/**
 * Forward-only flow (business rule 5). "requested" is the state before staff start packing.
 * TODO(backend): confirm the exact status strings.
 */
export type ShipmentStatus =
  | "requested"
  | "packing"
  | "shipped"
  | "arrived_in_iraq"
  | "out_for_delivery"
  | "delivered";

export interface Shipment {
  id: number;
  customer_id: number;
  customer_name: string;
  city: string;
  address: string;
  total_weight_kg: number;
  price: number;
  status: ShipmentStatus;
  created_at: string;
  package_ids: number[];
  driver_id: number | null;
  driver_name: string | null;
}

// ---------- Rates ----------

export interface CityRate {
  id?: number;
  city: string;
  price_per_kg: number;
}

export interface Rates {
  cities: CityRate[];
  delivery_fee: number;
}
