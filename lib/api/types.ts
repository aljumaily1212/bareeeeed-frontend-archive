// Types for the Bareeeeed API — taken from the backend's /docs (openapi.json).
// If a field name changes there, change it here.

export type Role = "customer" | "staff" | "driver";

/** Every API response is wrapped in this envelope. */
export type ApiEnvelope<T> =
  | { success: true; data: T; message: string }
  | { success: false; message: string; code?: string; errors?: Record<string, unknown> };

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
  /** Drivers only: the zone they deliver in (see lib/zones.ts). */
  zone?: string | null;
}

// ---------- Auth ----------

export interface LoginRequest {
  phone: string;
  password: string;
  /** Which account to open when one phone has a customer and a staff/driver account. */
  role?: Role;
}

/** The API returns the tokens and the role (no user name). The refresh token gets a new access token when it expires. */
export interface LoginResponse {
  access_token: string;
  token_type: string;
  role: Role;
  refresh_token?: string;
  expires_in?: number;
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

/** Delivery shift: before 4 PM or after 4 PM. Each warehouse has its own limit per shift. */
export type DeliveryShift = "morning" | "evening";

/** One shift of a day: `available` is false when it is full or less than 12 hours away. */
export interface ShiftSlot {
  booked: number;
  limit: number;
  available: boolean;
}

/** GET /delivery-slots?warehouse= — the next 7 days of one warehouse, grouped by day. */
export interface DeliverySlotDay {
  date: string; // YYYY-MM-DD
  morning: ShiftSlot;
  evening: ShiftSlot;
}

export interface Shipment {
  id: number;
  customer_id: number;
  package_ids: number[];
  city: string;
  /** The delivery zone (see lib/zones.ts): from the pin (Baghdad: the side of the Tigris); staff can correct it. */
  zone?: string | null;
  address: string;
  /** The map pin of the delivery address. */
  latitude?: number | null;
  longitude?: number | null;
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
  /** Re-delivery fees added so far (not inside `price`). */
  extra_fees?: number;
  /** What the driver collects: price + extra_fees. */
  amount_due?: number;
  /** Other shipments of the same customer that were merged into this one (display only: they no longer exist). */
  merged_from?: number[];
  /** The shipment's packages (staff endpoints). */
  packages?: { id: number; weight_kg: number; size: string; photo_url: string }[];
  /** All the shipment's packages are packed together in one box; staff record its weight and size. */
  box_weight_kg?: number | null;
  box_size?: string | null;
  /**
   * Which Iraq warehouse holds the shipment while it is "arrived_in_iraq": every shipment lands in
   * "baghdad" first, then staff move it to its city's warehouse. A warehouse id (lib/warehouses.ts).
   */
  current_warehouse?: string | null;
  /** Cash on delivery for now. */
  payment_method?: PaymentMethod;
  /** The day and shift chosen for the delivery (by the customer, or by staff over the phone). */
  delivery_date?: string | null;
  delivery_shift?: DeliveryShift | null;
  customer_phone?: string;
}

/** GET /warehouses — one Iraq warehouse: its shift limits and what it has right now. `id` is lowercase ("basra"). */
export interface WarehouseStats {
  id: string;
  morning_limit: number;
  evening_limit: number;
  /** Shipments in this warehouse now (arrived, waiting for a time or a driver). */
  in_warehouse: number;
  /** Shipments for this city still in the Baghdad warehouse (on the road to here). */
  on_the_way: number;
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
  /** The customer's profile picture (null = none), from GET /me. */
  photo_url?: string | null;
}

/** GET /me — the logged-in account: the real name (the login only gives the role), phone and photo. */
export interface Profile {
  id: number;
  name: string;
  phone: string;
  role: Role;
  photo_url: string | null;
  po_box_number: string | null;
}

/** GET /me/deletion-check — an account can only be deleted when nothing of it is still with us. */
export interface DeletionCheck {
  can_delete: boolean;
  packages_waiting: number;
  shipments_open: number;
}

export type FailReason = "not_home" | "wrong_address" | "refused" | "other";

/**
 * A driver couldn't deliver (customer not available, …) and asks staff to mark the delivery as failed.
 * Only staff can confirm it (GET /deliveries/failure-requests). `id` is the delivery's id.
 */
export interface FailureRequest {
  id: number;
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

/** GET /me/shipments — delivery_code is only filled while the shipment is out for delivery. */
export interface MyShipment extends Shipment {
  delivery_code: string | null;
  timeline: TimelineEntry[];
  /** What another delivery attempt costs (IQD), null when no redelivery is needed. */
  redelivery_fee?: number | null;
}

/**
 * POST /shipments — the customer picks arrived packages, a city, a delivery address and its map pin (required,
 * inside the city). The server sets the price, and the zone from the pin.
 */
export interface ShippingRequest {
  package_ids: number[];
  city: string;
  address: string;
  latitude: number;
  longitude: number;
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
