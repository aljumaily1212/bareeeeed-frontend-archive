export type Pin = { latitude: number; longitude: number };

export const CITY_CENTER: Record<string, Pin> = {
  Baghdad: { latitude: 33.3152, longitude: 44.3661 },
  Erbil: { latitude: 36.1911, longitude: 44.0092 },
  Najaf: { latitude: 31.9996, longitude: 44.3148 },
  Basra: { latitude: 30.5085, longitude: 47.7804 },
};

export const PIN_RADIUS_KM = 40;

export function distanceKm(a: Pin, b: Pin) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function pinInCity(pin: Pin, city: string) {
  const center = CITY_CENTER[city];
  return !center || distanceKm(pin, center) <= PIN_RADIUS_KM;
}

export function mapLink(pin: Pin) {
  return `https://www.google.com/maps?q=${pin.latitude},${pin.longitude}`;
}
