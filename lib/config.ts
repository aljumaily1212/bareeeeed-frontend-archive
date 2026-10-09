// All environment-based settings live here. Never read process.env anywhere else.

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

// Prices from the API are whole Iraqi dinars (e.g. 8000 per kg).
export const CURRENCY = "IQD";

// Link to the Android APK (DevOps hosts it on the team's server). Empty = "coming soon".
export const APK_URL = process.env.NEXT_PUBLIC_APK_URL ?? "";
