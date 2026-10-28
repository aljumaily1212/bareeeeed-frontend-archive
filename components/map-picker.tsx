"use client";

import dynamic from "next/dynamic";

/** The map for dropping the delivery pin. Leaflet needs the browser, so it is loaded only there. */
export const MapPicker = dynamic(() => import("./map-picker-inner"), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-lg bg-slate-100" />,
});
