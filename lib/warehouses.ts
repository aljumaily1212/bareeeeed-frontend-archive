"use client";

import { useSyncExternalStore } from "react";
import type { Locale } from "./i18n";

export type Warehouse = {
  id: string;
  city: string;
  name: { ar: string; en: string };
  area: { ar: string; en: string };
};

export const WAREHOUSES: Warehouse[] = [
  { id: "baghdad", city: "Baghdad", name: { ar: "مستودع بغداد", en: "Baghdad warehouse" }, area: { ar: "الكرادة", en: "Al-Karrada" } },
  { id: "erbil", city: "Erbil", name: { ar: "مستودع أربيل", en: "Erbil warehouse" }, area: { ar: "شارع 100", en: "100m Street" } },
  { id: "najaf", city: "Najaf", name: { ar: "مستودع النجف", en: "Najaf warehouse" }, area: { ar: "حي الأمير", en: "Al-Ameer district" } },
  { id: "basra", city: "Basra", name: { ar: "مستودع البصرة", en: "Basra warehouse" }, area: { ar: "العشار", en: "Al-Ashar" } },
];

export const HUB_WAREHOUSE = "baghdad";

export function warehouseForCity(city: string) {
  return WAREHOUSES.find((w) => w.city.toLowerCase() === city.trim().toLowerCase()) ?? null;
}

export function warehouseName(w: Warehouse, locale: Locale) {
  return w.name[locale];
}

export function atOwnWarehouse(s: { city: string; status: string; current_warehouse?: string | null }) {
  return s.status === "arrived_in_iraq" && !!s.current_warehouse && s.current_warehouse === warehouseForCity(s.city)?.id;
}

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
  }
  listeners.forEach((l) => l());
}

export function useWarehouse() {
  const id = useSyncExternalStore(subscribe, read, () => "all");
  const current = WAREHOUSES.find((w) => w.id === id) ?? null;
  return {
    id,
    current,
    inWarehouse: (city: string) => !current || warehouseForCity(city)?.id === current.id,
  };
}
