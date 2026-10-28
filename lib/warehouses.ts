"use client";

import { useSyncExternalStore } from "react";
import type { Locale } from "./i18n";

// The Iraq warehouses. Each one serves the city it is in, so a shipment goes to the warehouse of its city
// (the API's cities are exactly these four). The API has no warehouses yet, so the list lives here.

export type Warehouse = {
  id: string;
  city: string; // same spelling as the API's city
  name: { ar: string; en: string };
  area: { ar: string; en: string };
};

export const WAREHOUSES: Warehouse[] = [
  { id: "baghdad", city: "Baghdad", name: { ar: "مستودع بغداد", en: "Baghdad warehouse" }, area: { ar: "الكرادة", en: "Al-Karrada" } },
  { id: "erbil", city: "Erbil", name: { ar: "مستودع أربيل", en: "Erbil warehouse" }, area: { ar: "شارع 100", en: "100m Street" } },
  { id: "najaf", city: "Najaf", name: { ar: "مستودع النجف", en: "Najaf warehouse" }, area: { ar: "حي الأمير", en: "Al-Ameer district" } },
  { id: "basra", city: "Basra", name: { ar: "مستودع البصرة", en: "Basra warehouse" }, area: { ar: "العشار", en: "Al-Ashar" } },
];

/** Every shipment arrives in this warehouse first; from there it is moved to a city warehouse or sent out. */
export const HUB_WAREHOUSE = "baghdad";

/** The warehouse that handles shipments going to this city (null for a city with no warehouse). */
export function warehouseForCity(city: string) {
  return WAREHOUSES.find((w) => w.city.toLowerCase() === city.trim().toLowerCase()) ?? null;
}

export function warehouseName(w: Warehouse, locale: Locale) {
  return w.name[locale];
}

/** True when the shipment is in the warehouse of its own city: only then can a delivery time be picked. */
export function atOwnWarehouse(s: { city: string; status: string; current_warehouse?: string | null }) {
  return s.status === "arrived_in_iraq" && !!s.current_warehouse && s.current_warehouse === warehouseForCity(s.city)?.id;
}

// ---------- The warehouse the staff member works in (saved in this browser) ----------
// "all" shows every warehouse's shipments.

const KEY = "bareeed.warehouse";
const listeners = new Set<() => void>();

function read(): string {
  try {
    const v = localStorage.getItem(KEY);
    return v && WAREHOUSES.some((w) => w.id === v) ? v : "all";
  } catch {
    return "all";
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setWarehouse(id: string) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // ignore
  }
  listeners.forEach((l) => l());
}

/** The chosen warehouse ("all" or a warehouse id), and whether a shipment to `city` belongs to it. */
export function useWarehouse() {
  const id = useSyncExternalStore(subscribe, read, () => "all");
  const current = WAREHOUSES.find((w) => w.id === id) ?? null;
  return {
    id,
    current,
    inWarehouse: (city: string) => !current || warehouseForCity(city)?.id === current.id,
  };
}
