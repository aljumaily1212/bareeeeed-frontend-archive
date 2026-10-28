// The map pin of a delivery address. The API needs one for every typed address, inside the chosen city
// (within 40 km of it), and in Baghdad it decides the zone from the side of the Tigris the pin is on.

export type Pin = { latitude: number; longitude: number };

/** Roughly the middle of each city we deliver to (same spelling as the API's cities). */
export const CITY_CENTER: Record<string, Pin> = {
  Baghdad: { latitude: 33.3152, longitude: 44.3661 },
  Erbil: { latitude: 36.1911, longitude: 44.0092 },
  Najaf: { latitude: 31.9996, longitude: 44.3148 },
  Basra: { latitude: 30.5085, longitude: 47.7804 },
};

/** The API refuses a pin farther than this from the city. */
export const PIN_RADIUS_KM = 40;

/** Distance between two points on the Earth in km (haversine formula). */
export function distanceKm(a: Pin, b: Pin) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** True when the pin is inside the city (checked here first so the customer sees it before sending). */
export function pinInCity(pin: Pin, city: string) {
  const center = CITY_CENTER[city];
  return !center || distanceKm(pin, center) <= PIN_RADIUS_KM;
}

/** A link that opens the pin in Google Maps (for staff and drivers). */
export function mapLink(pin: Pin) {
  return `https://www.google.com/maps?q=${pin.latitude},${pin.longitude}`;
}
