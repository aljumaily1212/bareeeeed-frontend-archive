// All environment-based settings live here. Never read process.env anywhere else.

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

// Prices from the API are whole Iraqi dinars (e.g. 8000 per kg).
export const CURRENCY = "IQD";

// The site's public address (e.g. https://bareeeeed.iq), for the sitemap. Empty = no sitemap.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

/**
 * Pages only for logged-in staff and customers. Search engines are asked not to read them (robots.txt)
 * and not to list them ("noindex" header); only the landing page, the guide and the rules are public.
 * The list is a JSON file because next.config.ts reads it too (it can't load this TypeScript file).
 */
export { default as PRIVATE_PATHS } from "./private-paths.json";

// Link to the Android APK (DevOps hosts it on the team's server). Empty = "coming soon".
export const APK_URL = process.env.NEXT_PUBLIC_APK_URL ?? "";
