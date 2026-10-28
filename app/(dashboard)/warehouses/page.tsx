"use client";

import { CalendarClock, Check, MapPin, Warehouse as WarehouseIcon } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { HUB_WAREHOUSE, WAREHOUSES, setWarehouse, useWarehouse, warehouseForCity, warehouseName } from "@/lib/warehouses";
import { CardsSkeleton } from "@/components/skeleton";
import { Button, ErrorState, PageHeader } from "@/components/common";

export default function WarehousesPage() {
  const { t, locale } = useT();
  const { id: chosen } = useWarehouse();
  // In the warehouse and on the way come from GET /warehouses; out and delivered are counted from the shipments.
  const { state, reload } = useLoad(async () => {
    const [stats, shipments] = await Promise.all([api.listWarehouses(), api.listShipments()]);
    return { stats, shipments };
  });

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
          const stats = state.data.stats.find((x) => x.id === w.id);
          const city = state.data.shipments.filter((s) => warehouseForCity(s.city)?.id === w.id);
          const counts = [
            { label: t("warehouse.waiting"), n: stats?.in_warehouse ?? 0 },
            // Still in Baghdad, on the road here (Baghdad itself has none).
            ...(w.id === HUB_WAREHOUSE ? [] : [{ label: t("warehouse.onTheWay"), n: stats?.on_the_way ?? 0 }]),
            { label: t("warehouse.out"), n: city.filter((s) => s.status === "out_for_delivery").length },
            { label: t("warehouse.delivered"), n: city.filter((s) => s.status === "delivered").length },
          ];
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

              <dl className={`mt-4 grid gap-2 text-center ${counts.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
                {counts.map(({ label, n }) => (
                  <div key={label} className="flex flex-col-reverse justify-end rounded-lg bg-slate-50 p-2">
                    <dt className="text-xs text-slate-500">{label}</dt>
                    <dd className="text-xl font-bold">{n}</dd>
                  </div>
                ))}
              </dl>
              {stats && (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                  <CalendarClock className="size-3.5" aria-hidden />
                  {t("warehouse.limits", { morning: stats.morning_limit, evening: stats.evening_limit })}
                </p>
              )}

              <Button
                variant={active ? "primary" : "secondary"}
                className="mt-4 w-full"
                onClick={() => {
                  // Same setting as the list at the top: every page now shows only this warehouse's shipments.
                  setWarehouse(active ? "all" : w.id);
                  toast.success(active ? t("toast.warehouseAll") : t("toast.warehousePicked", { name: warehouseName(w, locale) }));
                }}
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
