import type { Locale } from "./i18n";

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

export function zoneName(id: string | null | undefined, locale: Locale) {
  const zone = ZONES.find((z) => z.id === id);
  return zone ? zone.name[locale] : null;
}

export function zoneLabel(zone: Zone, locale: Locale) {
  return zonesOf(zone.city).length > 1 ? `${zone.name[locale]} · ${zone.city}` : zone.name[locale];
}
