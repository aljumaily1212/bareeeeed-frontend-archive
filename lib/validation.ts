import { z } from "zod";
import type { MessageKey } from "./i18n/en";

// All form rules in one place. Error messages are translation keys (see lib/i18n),
// so the same schema shows Arabic or English errors.
// Remember: the API checks everything again — this is for a fast, friendly UI.

const msg = (key: MessageKey) => key;

export const MAX_PHOTO_MB = 5;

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

export const packageSchema = z.object({
  po_box_number: z.string().trim().min(1, msg("v.required")),
  weight_kg: z.number({ error: msg("v.number") }).positive(msg("v.positive")).max(100, msg("v.weightMax")),
  size: z.string().trim().min(1, msg("v.required")).max(50, msg("v.sizeMax")), // free text, e.g. "30x20x10 cm"
  photo: z
    .custom<File>(isFile, { error: msg("v.photoRequired") })
    .refine((f) => f.type.startsWith("image/"), msg("v.photoType"))
    .refine((f) => f.size <= MAX_PHOTO_MB * 1024 * 1024, msg("v.photoSize")),
});
export type PackageForm = z.infer<typeof packageSchema>;

// ---------- Rates ----------

// One row per city. The API only accepts whole numbers of 0 or more.
const wholeNumber = z.number({ error: msg("v.number") }).int(msg("v.int")).min(0, msg("v.min0"));

export const ratesSchema = z
  .object({
    cities: z
      .array(
        z.object({
          id: z.number().optional(),
          city: z.string().trim().min(1, msg("v.required")),
          price_per_kg: wholeNumber,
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
