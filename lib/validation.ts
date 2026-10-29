import { z } from "zod";
import type { MessageKey } from "./i18n/en";

// All form rules in one place. Error messages are translation keys (see lib/i18n),
// so the same schema shows Arabic or English errors.
// Remember: the API checks everything again — this is for a fast, friendly UI.

const msg = (key: MessageKey) => key;

export const MAX_PHOTO_MB = 5;

/** The API's limits (from its /docs), so a form never sends something the API would refuse. Also used as maxLength. */
export const LIMITS = { name: 100, password: 128, poBox: 20, address: 200, packageKg: 100, boxKg: 1000, rate: 1_000_000 } as const;

// ---------- Login ----------

export const loginSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, msg("v.required"))
    .regex(/^07\d{9}$/, msg("v.phoneFormat")),
  password: z.string().min(1, msg("v.required")),
});
export type LoginForm = z.infer<typeof loginSchema>;

// ---------- Receive package ----------

const isFile = (v: unknown): v is File => typeof File !== "undefined" && v instanceof File;

// Size = length × width × height in cm, e.g. "30x20x10", "30 × 20 × 10 cm" or "30*20*10".
// Each side is 1–999 (decimals allowed). It is sent in one clean form: "30x20x10 cm".
// The API still takes free text today (asked backend to check it too).
const SIZE = /^(\d{1,3}(?:\.\d+)?)\s*[x×*]\s*(\d{1,3}(?:\.\d+)?)\s*[x×*]\s*(\d{1,3}(?:\.\d+)?)\s*(?:cm)?$/i;
const packageSize = z
  .string()
  .trim()
  .min(1, msg("v.required"))
  // One check (zod runs every check even after one fails, so match() must not be trusted blindly).
  .refine((s) => {
    const m = s.match(SIZE);
    return !!m && m.slice(1, 4).every((n) => Number(n) > 0);
  }, msg("v.sizeFormat"))
  .transform((s) => {
    const m = s.match(SIZE);
    return m ? `${m[1]}x${m[2]}x${m[3]} cm` : s;
  });

export const packageSchema = z.object({
  po_box_number: z.string().trim().min(1, msg("v.required")).max(LIMITS.poBox, msg("v.poBoxMax")),
  weight_kg: z.number({ error: msg("v.number") }).positive(msg("v.positive")).max(LIMITS.packageKg, msg("v.weightMax")),
  size: packageSize,
  photo: z
    .custom<File>(isFile, { error: msg("v.photoRequired") })
    .refine((f) => f.type.startsWith("image/"), msg("v.photoType"))
    .refine((f) => f.size <= MAX_PHOTO_MB * 1024 * 1024, msg("v.photoSize")),
});
export type PackageForm = z.infer<typeof packageSchema>;

// The one box a shipment is packed in: all its packages go together, weighed and measured again.
// A merged box can be heavier than one package, so its limit is the API's 1000 kg.
export const boxSchema = z.object({
  weight_kg: z.number({ error: msg("v.number") }).positive(msg("v.positive")).max(LIMITS.boxKg, msg("v.boxWeightMax")),
  size: packageSize,
});
export type BoxForm = z.infer<typeof boxSchema>;

// ---------- Rates ----------

// One row per city. Whole numbers up to 1,000,000; the price per kg must be more than 0, the delivery fee can be 0.
const wholeNumber = z.number({ error: msg("v.number") }).int(msg("v.int")).min(0, msg("v.min0")).max(LIMITS.rate, msg("v.rateMax"));

export const ratesSchema = z
  .object({
    cities: z
      .array(
        z.object({
          id: z.number().optional(),
          city: z.string().trim().min(1, msg("v.required")),
          price_per_kg: wholeNumber.refine((n) => n > 0, msg("v.positive")),
          delivery_fee: wholeNumber,
        }),
      )
      .min(1, msg("v.citiesMin")),
  })
  .superRefine((data, ctx) => {
    // The same city can't be listed twice.
    const seen = new Set<string>();
    data.cities.forEach((c, i) => {
      const name = c.city.trim().toLowerCase();
      if (name && seen.has(name)) {
        ctx.addIssue({ code: "custom", path: ["cities", i, "city"], message: msg("v.cityDuplicate") });
      }
      seen.add(name);
    });
  });
export type RatesForm = z.infer<typeof ratesSchema>;

// ---------- Users ----------

// Same rules as the API: name 2–100, phone 10–15 digits (optional +), password 8–128.
const userName = z.string().trim().min(2, msg("v.nameMin")).max(LIMITS.name, msg("v.nameMax"));
const userPhone = z
  .string()
  .trim()
  .regex(/^\+?[0-9]{10,15}$/, msg("v.phoneApi"));
const userPassword = z.string().min(8, msg("v.passwordMin")).max(LIMITS.password, msg("v.passwordMax"));

// A driver works in one zone (lib/zones.ts); staff accounts have none.
const driverZone = <T extends { role: string; zone?: string }>(d: T) => d.role !== "driver" || !!d.zone;

export const userCreateSchema = z
  .object({
    name: userName,
    phone: userPhone,
    password: userPassword,
    role: z.enum(["staff", "driver"]),
    zone: z.string().optional(),
  })
  .refine(driverZone, { path: ["zone"], message: msg("v.zone") });
export type UserCreateForm = z.infer<typeof userCreateSchema>;

export const userEditSchema = z
  .object({
    name: userName,
    phone: userPhone,
    role: z.enum(["staff", "driver", "customer"]),
    zone: z.string().optional(),
  })
  .refine(driverZone, { path: ["zone"], message: msg("v.zone") });
export type UserEditForm = z.infer<typeof userEditSchema>;

export const passwordResetSchema = z
  .object({ password: userPassword, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: msg("v.passwordMatch") });
export type PasswordResetForm = z.infer<typeof passwordResetSchema>;

// ---------- Customer account ----------

// Iraqi mobile number (same as the login), name ≥ 2, password ≥ 8, typed twice.
export const registerSchema = z
  .object({
    name: userName,
    phone: loginSchema.shape.phone,
    password: userPassword,
    confirm: z.string(),
    // Same as the app: the rules must be accepted before the account is created.
    agree: z.boolean().refine((v) => v, msg("v.agree")),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: msg("v.passwordMatch") });
export type RegisterForm = z.infer<typeof registerSchema>;

// Request shipping: the packages are picked with checkboxes; the form holds the city and the address in Iraq.
export const shippingSchema = z.object({
  city: z.string().min(1, msg("v.required")),
  address: z.string().trim().min(5, msg("v.addressMin")).max(LIMITS.address, msg("v.addressMax")),
});
export type ShippingForm = z.infer<typeof shippingSchema>;
