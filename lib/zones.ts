import type { Locale } from "./i18n";

// Delivery zones (the API's Zone values). Baghdad is split in two (Karkh and Rusafa); every other city
// is one zone, filled in by the server. Drivers deliver in one zone; staff set the zone of Baghdad shipments.

export type Zone = { id: string; city: string; name: { ar: string; en: string } };

export const ZONES: Zone[] = [
  { id: "baghdad_karkh", city: "Baghdad", name: { ar: "الكرخ", en: "Karkh" } },
  { id: "baghdad_rusafa", city: "Baghdad", name: { ar: "الرصافة", en: "Rusafa" } },
  { id: "erbil", city: "Erbil", name: { ar: "أربيل", en: "Erbil" } },
  { id: "najaf", city: "Najaf", name: { ar: "النجف", en: "Najaf" } },
  { id: "basra", city: "Basra", name: { ar: "البصرة", en: "Basra" } },
];

export function zonesOf(city: string) {
  return ZONES.filter((z) => z.city.toLowerCase() === city.trim().toLowerCase());
}

/** The zone's name in the site's language, or null for a shipment without a zone. */
export function zoneName(id: string | null | undefined, locale: Locale) {
  const zone = ZONES.find((z) => z.id === id);
  return zone ? zone.name[locale] : null;
}

/** "Karkh · Baghdad" for a part of a city; just "Erbil" when the zone is the whole city. */
export function zoneLabel(zone: Zone, locale: Locale) {
  return zonesOf(zone.city).length > 1 ? `${zone.name[locale]} · ${zone.city}` : zone.name[locale];
}
