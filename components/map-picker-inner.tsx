"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { LocateFixed } from "lucide-react";
import { toast } from "sonner";
import { CITY_CENTER, type Pin } from "@/lib/geo";
import { useT } from "@/lib/i18n";

// The pin is drawn with HTML (not Leaflet's default PNG icons, which bundlers break).
const PIN_ICON = L.divIcon({
  className: "",
  html: `<svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg"><path d="M16 0C7.2 0 0 7.2 0 16c0 12 16 26 16 26s16-14 16-26C32 7.2 24.8 0 16 0z" fill="#6d28d9"/><circle cx="16" cy="16" r="6" fill="#fff"/></svg>`,
  iconSize: [32, 42],
  iconAnchor: [16, 42],
});

export type MapPickerProps = {
  /** The chosen city: the map moves there when it changes. */
  city: string;
  value: Pin | null;
  onChange: (pin: Pin) => void;
};

/** Click (or tap) on the map to drop the pin; drag it to fix it; or use the phone's location. */
export default function MapPickerInner({ city, value, onChange }: MapPickerProps) {
  const center = CITY_CENTER[city] ?? CITY_CENTER.Baghdad;
  return (
    // Leaflet's controls expect left-to-right, also on the Arabic page.
    <div dir="ltr" className="relative isolate h-64 overflow-hidden rounded-lg border border-slate-200">
      <MapContainer center={[center.latitude, center.longitude]} zoom={12} className="size-full" scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FollowCity city={city} />
        <DropPin onChange={onChange} />
        {value && (
          <Marker
            position={[value.latitude, value.longitude]}
            icon={PIN_ICON}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const { lat, lng } = (e.target as L.Marker).getLatLng();
                onChange({ latitude: lat, longitude: lng });
              },
            }}
          />
        )}
        <MyLocation onChange={onChange} />
      </MapContainer>
    </div>
  );
}

/** Move the map to the city when the customer picks another one. */
function FollowCity({ city }: { city: string }) {
  const map = useMap();
  useEffect(() => {
    const c = CITY_CENTER[city];
    if (c) map.setView([c.latitude, c.longitude], 12);
  }, [city, map]);
  return null;
}

function DropPin({ onChange }: { onChange: (pin: Pin) => void }) {
  useMapEvents({
    click: (e) => {
      // A click on the "My location" button also reaches the map: don't drop a pin under the button.
      if ((e.originalEvent.target as HTMLElement).closest("button")) return;
      onChange({ latitude: e.latlng.lat, longitude: e.latlng.lng });
    },
  });
  return null;
}

/** "My location": the browser asks the customer first; the pin goes where they are. */
function MyLocation({ onChange }: { onChange: (pin: Pin) => void }) {
  const { t } = useT();
  const map = useMap();
  const [busy, setBusy] = useState(false);

  function locate() {
    if (!navigator.geolocation) return toast.error(t("map.noLocation"));
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(false);
        onChange({ latitude: coords.latitude, longitude: coords.longitude });
        map.setView([coords.latitude, coords.longitude], 16);
      },
      () => {
        setBusy(false);
        toast.error(t("map.noLocation"));
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <button
      type="button"
      onClick={locate}
      disabled={busy}
      className="absolute end-2 top-2 z-[1000] flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-60"
    >
      <LocateFixed className={`size-3.5 ${busy ? "animate-pulse" : ""}`} aria-hidden />
      {t("map.myLocation")}
    </button>
  );
}
