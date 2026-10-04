// All environment-based settings live here. Never read process.env anywhere else.

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

// TODO(team): agree on the currency in Week 1 (scope §10).
export const CURRENCY = "USD";

// Link to the Android APK (DevOps hosts it on the team's server). Empty = "coming soon".
export const APK_URL = process.env.NEXT_PUBLIC_APK_URL ?? "";
