"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CircleAlert, Phone, Truck } from "lucide-react";
import { api } from "@/lib/api";
import { customerName } from "@/lib/display";
import { errorText, useT } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { useWarehouse } from "@/lib/warehouses";
import { CardsSkeleton } from "@/components/skeleton";
import { WarehouseNote } from "@/components/warehouse";
import { Button, EmptyState, ErrorState, PageHeader, dateTime } from "@/components/common";

/**
 * A driver who can't deliver (customer not available, …) sends a request from the app.
 * Only staff decide: confirm → the shipment goes back to "arrived in Iraq"; reject → the driver tries again.
 */
export default function FailedDeliveriesPage() {
  const { t, locale } = useT();
  const { state, reload, setData } = useLoad(() => api.listFailureRequests());
  const { inWarehouse } = useWarehouse();
  // `id` is the delivery's id (what the API confirms or rejects); the toast names the shipment.
  const [busy, setBusy] = useState<{ id: number; action: "confirm" | "reject" } | null>(null);

  async function decide(id: number, shipmentId: number, action: "confirm" | "reject") {
    setBusy({ id, action });
    try {
      if (action === "confirm") await api.confirmFailure(id);
      else await api.rejectFailure(id);
      setData((list) => list.filter((r) => r.id !== id));
      toast.success(t(action === "confirm" ? "toast.failureConfirmed" : "toast.failureRejected", { id: shipmentId }));
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setBusy(null);
    }
  }

  const header = (
    <PageHeader
      title={t("failures.title")}
      description={t("failures.description")}
      action={
        <Button variant="secondary" onClick={reload}>
          {t("common.refresh")}
        </Button>
      }
    />
  );

  if (state.status === "loading") return <>{header}<CardsSkeleton /></>;
  if (state.status === "error") return <>{header}<ErrorState message={errorText(state.error, t)} onRetry={reload} /></>;

  const requests = state.data.filter((r) => inWarehouse(r.shipment.city));

  return (
    <>
      {header}
      <WarehouseNote />
      {requests.length === 0 ? (
        <EmptyState title={t("failures.empty")} description={t("failures.emptyHint")} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {requests.map((r) => {
            const s = r.shipment;
            return (
              <article key={r.id} className="rounded-xl border border-amber-200 bg-white p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      #{s.id} · {customerName(s, t)}
                    </p>
                    {s.customer_phone && (
                      <p className="flex items-center gap-1 text-sm text-slate-500">
                        <Phone className="size-3.5" aria-hidden />
                        <span dir="ltr">{s.customer_phone}</span>
                      </p>
                    )}
                    <p className="text-sm text-slate-500">
                      {s.address}, {s.city}
                    </p>
                  </div>
                  <span className="whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                    {t("failures.pending")}
                  </span>
                </div>

                <div className="mt-4 space-y-1 rounded-lg bg-amber-50 p-3 text-sm">
                  <p className="flex items-center gap-2 font-medium text-amber-900">
                    <CircleAlert className="size-4" aria-hidden />
                    {t("failures.reason")} {t(`fail.${r.reason}`)}
                  </p>
                  {r.note && (
                    <p dir="auto" className="text-amber-800">
                      “{r.note}”
                    </p>
                  )}
                  <p className="flex items-center gap-2 text-xs text-amber-700">
                    <Truck className="size-3.5" aria-hidden />
                    {t("failures.by", { name: r.driver_name ?? `#${r.driver_id}`, time: dateTime(r.requested_at, locale) })}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    variant="danger"
                    onClick={() => decide(r.id, s.id, "confirm")}
                    loading={busy?.id === r.id && busy.action === "confirm"}
                    disabled={busy?.id === r.id}
                  >
                    {t("failures.confirm")}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => decide(r.id, s.id, "reject")}
                    loading={busy?.id === r.id && busy.action === "reject"}
                    disabled={busy?.id === r.id}
                  >
                    {t("failures.reject")}
                  </Button>
                </div>
                <p className="mt-2 text-xs text-slate-400">{t("failures.help")}</p>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
