export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

export const CURRENCY = "IQD";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

export { default as PRIVATE_PATHS } from "./private-paths.json";

export const APK_URL = process.env.NEXT_PUBLIC_APK_URL || "/downloads/bareed.apk";
