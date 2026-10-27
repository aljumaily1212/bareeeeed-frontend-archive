"use client";

import { Check, MapPin, Warehouse as WarehouseIcon } from "lucide-react";
import { api, type ShipmentStatus } from "@/lib/api";
import { errorText, useT, type MessageKey } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { HUB_WAREHOUSE, WAREHOUSES, setWarehouse, useWarehouse, warehouseForCity, warehouseName } from "@/lib/warehouses";
import { CardsSkeleton } from "@/components/skeleton";
import { Button, ErrorState, PageHeader } from "@/components/common";

// What each warehouse in Iraq has right now: waiting for a driver, out with a driver, delivered.
const COUNTS: { status: ShipmentStatus; label: MessageKey }[] = [
  { status: "arrived_in_iraq", label: "warehouse.waiting" },
  { status: "out_for_delivery", label: "warehouse.out" },
  { status: "delivered", label: "warehouse.delivered" },
];

export default function WarehousesPage() {
  const { t, locale } = useT();
  const { id: chosen } = useWarehouse();
  const { state, reload } = useLoad(() => api.listShipments());

  const header = (
    <PageHeader
      title={t("warehouse.title")}
      description={t("warehouse.description")}
      action={
        <Button variant="secondary" onClick={reload}>
          {t("common.refresh")}
        </Button>
      }
    />
  );

  if (state.status === "loading") return <>{header}<CardsSkeleton count={4} /></>;
  if (state.status === "error") return <>{header}<ErrorState message={errorText(state.error, t)} onRetry={reload} /></>;

  return (
    <>
      {header}
      <div className="grid gap-4 sm:grid-cols-2">
        {WAREHOUSES.map((w) => {
          // Waiting for a driver = in THIS warehouse now; the rest by the city they go to.
          const mine = state.data.filter((s) => (s.status === "arrived_in_iraq" ? (s.current_warehouse ?? HUB_WAREHOUSE) === w.id : warehouseForCity(s.city)?.id === w.id));
          const active = chosen === w.id;
          return (
            <article
              key={w.id}
              className={`rounded-xl border bg-white p-5 ${active ? "border-brand-400 ring-2 ring-brand-100" : "border-slate-200"}`}
            >
              <div className="flex items-start gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <WarehouseIcon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold">{warehouseName(w, locale)}</h2>
                  <p className="flex items-center gap-1 text-sm text-slate-500">
                    <MapPin className="size-3.5" aria-hidden />
                    {w.area[locale]}
                  </p>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                {COUNTS.map(({ status, label }) => (
                  <div key={status} className="rounded-lg bg-slate-50 p-2">
                    <dd className="text-xl font-bold">{mine.filter((s) => s.status === status).length}</dd>
                    <dt className="text-xs text-slate-500">{t(label)}</dt>
                  </div>
                ))}
              </dl>

              <Button
                variant={active ? "primary" : "secondary"}
                className="mt-4 w-full"
                onClick={() => setWarehouse(active ? "all" : w.id)}
              >
                {active && <Check className="size-4" aria-hidden />}
                {t(active ? "warehouse.current" : "warehouse.pick")}
              </Button>
            </article>
          );
        })}
      </div>
    </>
  );
}
