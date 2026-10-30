"use client";

import dynamic from "next/dynamic";

export const MapPicker = dynamic(() => import("./map-picker-inner"), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-lg bg-slate-100" />,
});
