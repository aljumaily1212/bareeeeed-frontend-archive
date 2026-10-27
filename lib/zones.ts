import type { Locale } from "./i18n";

// Delivery zones: each city is split into zones so shipments (and drivers' routes) are grouped by area.
// The customer picks the zone with the city; staff see shipments separated by zone.

export type Zone = { id: string; city: string; name: { ar: string; en: string } };

export const ZONES: Zone[] = [
  { id: "baghdad-karkh", city: "Baghdad", name: { ar: "الكرخ", en: "Karkh" } },
  { id: "baghdad-rusafa", city: "Baghdad", name: { ar: "الرصافة", en: "Rusafa" } },
  { id: "erbil-center", city: "Erbil", name: { ar: "مركز أربيل", en: "Erbil center" } },
  { id: "erbil-ankawa", city: "Erbil", name: { ar: "عنكاوة", en: "Ankawa" } },
  { id: "najaf-center", city: "Najaf", name: { ar: "مركز النجف", en: "Najaf center" } },
  { id: "najaf-kufa", city: "Najaf", name: { ar: "الكوفة", en: "Kufa" } },
  { id: "basra-center", city: "Basra", name: { ar: "مركز البصرة", en: "Basra center" } },
  { id: "basra-zubair", city: "Basra", name: { ar: "الزبير", en: "Zubair" } },
];

export function zonesOf(city: string) {
  return ZONES.filter((z) => z.city.toLowerCase() === city.trim().toLowerCase());
}

/** The zone's name in the site's language, or null for a shipment without a zone. */
export function zoneName(id: string | null | undefined, locale: Locale) {
  const zone = ZONES.find((z) => z.id === id);
  return zone ? zone.name[locale] : null;
}
