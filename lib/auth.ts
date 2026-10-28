"use client";

import { useSyncExternalStore } from "react";
import type { Role, User } from "./api/types";

// The session (token + user) is kept in localStorage so a page refresh keeps you logged in.

const KEY = "bareeed.session";

export interface Session {
  token: string;
  /** Swapped for a new token when the API says the old one expired (POST /auth/refresh). */
  refreshToken?: string;
  user: User;
}

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function readSession(): Session | null {
  const raw = readRaw();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  return readSession()?.token ?? null;
}

export function getRefreshToken(): string | null {
  return readSession()?.refreshToken ?? null;
}

/** After a refresh: the same user with the new tokens. */
export function updateTokens(token: string, refreshToken: string) {
  const session = readSession();
  if (session) saveSession({ ...session, token, refreshToken });
}

export function saveSession(session: Session) {
  localStorage.setItem(KEY, JSON.stringify(session));
  emit();
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * `ready` is false while rendering on the server / before hydration (we don't know yet).
 * After that, `session` is the logged-in user or null.
 */
export function useSession(): { session: Session | null; ready: boolean } {
  const raw = useSyncExternalStore(subscribe, readRaw, () => undefined);
  if (raw === undefined) return { session: null, ready: false };
  if (raw === null) return { session: null, ready: true };
  try {
    return { session: JSON.parse(raw) as Session, ready: true };
  } catch {
    return { session: null, ready: true };
  }
}

/** Which roles may use the dashboard. The API still checks every permission. */
export function canUseDashboard(role: Role) {
  return role === "staff";
}

/** True when a staff account is logged in (used to show "Dashboard" instead of "Staff login"). */
export function useIsStaff(): boolean {
  const { session } = useSession();
  return !!session && canUseDashboard(session.user.role);
}

/** True when a customer account is logged in (the customer area at /account). */
export function useIsCustomer(): boolean {
  const { session } = useSession();
  return session?.user.role === "customer";
}
