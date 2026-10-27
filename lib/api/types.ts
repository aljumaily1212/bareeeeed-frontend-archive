// Types for the Bareeeeed API — taken from the backend's /docs (openapi.json).
// If a field name changes there, change it here.

export type Role = "customer" | "staff" | "driver";

/** Every API response is wrapped in this envelope. */
export type ApiEnvelope<T> =
  | { success: true; data: T; message: string }
  | { success: false; message: string; errors?: Record<string, unknown> };

/** One page of a long list (GET /shipments). Max page_size is 100. */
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
  /** Drivers only: the zone they deliver in (see lib/zones.ts). Proposed for the backend. */
  zone?: string | null;
}

// ---------- Auth ----------

export interface LoginRequest {
  phone: string;
  password: string;
}

/** The API returns only the token and the role (no user name). */
export interface LoginResponse {
  access_token: string;
  token_type: string;
  role: Role;
}

// ---------- Packages ----------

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

/** GET /po-boxes/{number}: who owns a PO box and how many packages are waiting in the warehouse. */
export interface PoBox {
  number: string;
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  customer_is_active: boolean;
  packages_waiting: number;
}

/** Sent as multipart/form-data to POST /packages. `size` is free text, e.g. "30x20x10 cm". */
export interface CreatePackageRequest {
  po_box_number: string;
  weight_kg: number;
  size: string;
  photo: File;
}

// ---------- Shipments ----------

/**
 * Forward-only flow (business rule 5). Staff move packing → shipped → arrived_in_iraq by hand;
 * assigning a driver sends it out_for_delivery; the driver marks it delivered in the app.
 * A failed delivery goes back to arrived_in_iraq so staff can assign a driver again.
 */
export type ShipmentStatus =
  | "requested"
  | "packing"
  | "shipped"
  | "arrived_in_iraq"
  | "out_for_delivery"
  | "delivered";

/** How the customer pays. Only cash on delivery for now (the driver collects the price). */
export type PaymentMethod = "cash";

/** Delivery shift: before 4 PM (max 50 shipments a day) or after 4 PM (max 100). */
export type DeliveryShift = "morning" | "evening";

/** GET /delivery-slots — how full each upcoming day's shifts are. */
export interface DeliverySlotDay {
  date: string; // YYYY-MM-DD
  morning: { booked: number; limit: number };
  evening: { booked: number; limit: number };
}

export interface Shipment {
  id: number;
  customer_id: number;
  package_ids: number[];
  city: string;
  /** The delivery zone inside the city (see lib/zones.ts), set by staff. Only drivers of this zone can take it. */
  zone?: string | null;
  address: string;
  total_weight_kg: number;
  price: number;
  status: ShipmentStatus;
  driver_id: number | null;
  created_at: string;
  /** Sent by the staff endpoints (GET /shipments, status, driver). Optional so older data still works. */
  customer_name?: string;
  /** The driver asked to mark it as failed and staff haven't answered yet (proposed for the backend). */
  failure_pending?: boolean;
  /** Delivery failed (confirmed by staff): waiting for the customer to ask for another delivery. No driver until then. */
  redelivery_needed?: boolean;
  /** Re-delivery fees added to the price so far (already inside `price`). */
  extra_fees?: number;
  /** Other shipments of the same customer that were merged into this one (proposed for the backend). */
  merged_from?: number[];
  /** All the shipment's packages are packed together in one box; staff record its weight and size (proposed). */
  box_weight_kg?: number | null;
  box_size?: string | null;
  /**
   * Which Iraq warehouse holds the shipment while it is "arrived_in_iraq": every shipment lands in
   * "baghdad" first, then staff move it to a city warehouse or send it straight out for delivery.
   */
  current_warehouse?: string | null;
  /** Cash on delivery for now (proposed for the backend). */
  payment_method?: PaymentMethod;
  /** The day and shift the customer chose for the delivery (proposed for the backend). */
  delivery_date?: string | null;
  delivery_shift?: DeliveryShift | null;
  customer_phone?: string;
}

// ---------- Rates ----------

/** One row per city. Prices are whole numbers. `city_ar` is the Arabic name (sent by the API, not saved by us). */
export interface CityRate {
  id?: number;
  city: string;
  city_ar?: string;
  price_per_kg: number;
  delivery_fee: number;
}

// ---------- User management (staff only) ----------

/** A user as shown on the Users page (GET /users). Customers also have their PO box number. */
export interface ManagedUser extends User {
  is_active: boolean;
  created_at: string;
  po_box_number?: string | null;
}

/** POST /users — staff create staff and driver accounts (customers register themselves). */
export interface CreateUserRequest {
  name: string;
  phone: string;
  password: string;
  role: "staff" | "driver";
  zone?: string | null;
}

/** PATCH /users/{id} — change details, or ban/unban with is_active. */
export interface UpdateUserRequest {
  name?: string;
  phone?: string;
  role?: Role;
  is_active?: boolean;
  zone?: string | null;
}

// ---------- Customer (the same endpoints the mobile app uses) ----------

/** POST /auth/register — creates a customer account with its own PO box. */
export interface RegisterRequest {
  name: string;
  phone: string;
  password: string;
}

export interface RegisterResult {
  user: User;
  po_box_number: string;
}

/** GET /me/address — the customer's US address (the one they use at checkout in US stores). */
export interface Address {
  name: string;
  po_box_number: string;
  street: string;
  city: string;
  state: string;
  zip_code: string;
  country?: string;
  full_address: string;
  /** The customer's profile picture (null = none). Proposed for the backend with PUT/DELETE /me/photo. */
  photo_url?: string | null;
}

export type FailReason = "not_home" | "wrong_address" | "refused" | "other";

/**
 * A driver couldn't deliver (customer not available, …) and asks staff to mark the delivery as failed.
 * Only staff can confirm it (proposed: GET /deliveries/failure-requests).
 */
export interface FailureRequest {
  shipment: Shipment;
  driver_id: number;
  driver_name?: string;
  reason: FailReason;
  note: string | null;
  requested_at: string;
}

/** One step in a shipment's tracking history. A failed delivery has a reason and sends it back to arrived_in_iraq. */
export interface TimelineEntry {
  /** "warehouse_transfer": moved from the Baghdad warehouse to the city's warehouse (`warehouse`). */
  event: "status_changed" | "delivery_failed" | "warehouse_transfer";
  status: ShipmentStatus | null;
  reason: FailReason | null;
  note: string | null;
  at: string;
  warehouse?: string | null;
}

/** GET /me/shipments — delivery_code is only filled while the shipment is out for delivery. */
export interface MyShipment extends Shipment {
  delivery_code: string | null;
  timeline: TimelineEntry[];
  /** What another delivery attempt costs (shown while redelivery_needed). */
  redelivery_fee?: number;
}

/** POST /shipments — the customer picks arrived packages, a city and a delivery address. The server sets the price. */
export interface ShippingRequest {
  package_ids: number[];
  city: string;
  address: string;
  payment_method: PaymentMethod;
}

/** GET /shipping/quote?weight=&city= — price = weight × city rate + delivery fee. */
export interface Quote {
  city: string;
  weight_kg: number;
  price_per_kg: number;
  delivery_fee: number;
  price: number;
}
