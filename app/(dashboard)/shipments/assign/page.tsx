"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { customerName, driverName } from "@/lib/display";
import { useLoad } from "@/lib/useLoad";
import { CardsSkeleton } from "@/components/skeleton";
import { Button, EmptyState, ErrorState, PageHeader, Select } from "@/components/common";

export default function AssignDriverPage() {
  const { t } = useT();
  // Shipments that arrived in Iraq wait here for a driver. Assigning one sends the shipment
  // out for delivery, so it leaves this list. A failed delivery comes back here.
  const { state, reload, setData } = useLoad(async () => {
    const [shipments, drivers] = await Promise.all([api.listShipments("arrived_in_iraq"), api.listDrivers()]);
    return { shipments, drivers };
  });
  const [choice, setChoice] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  async function assign(shipmentId: number) {
    const driverId = Number(choice[shipmentId] ?? 0);
    if (!driverId) {
      toast.error(t("v.chooseDriver"));
      return;
    }
    setBusyId(shipmentId);
    try {
      const updated = await api.assignDriver(shipmentId, driverId);
      setData((d) => ({ ...d, shipments: d.shipments.filter((s) => s.id !== shipmentId) }));
      const name = driverName(updated.driver_id, state.status === "success" ? state.data.drivers : []) ?? "";
      toast.success(t("toast.driverAssigned", { driver: name, id: shipmentId }));
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setBusyId(null);
    }
  }

  const header = (
    <PageHeader
      title={t("assign.title")}
      description={t("assign.description")}
      action={
        <Button variant="secondary" onClick={reload}>
          {t("common.refresh")}
        </Button>
      }
    />
  );

  if (state.status === "loading") return <>{header}<CardsSkeleton /></>;
  if (state.status === "error") return <>{header}<ErrorState message={errorText(state.error, t)} onRetry={reload} /></>;

  const { shipments, drivers } = state.data;
  if (shipments.length === 0) {
    return (
      <>
        {header}
        <EmptyState title={t("assign.empty")} description={t("assign.emptyHint")} />
      </>
    );
  }

  return (
    <>
      {header}
      <div className="grid gap-3 sm:grid-cols-2">
        {shipments.map((s) => (
          <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold">
                  #{s.id} · {customerName(s, t)}
                </p>
                {s.customer_phone && (
                  <p className="text-sm text-slate-500" dir="ltr">
                    {s.customer_phone}
                  </p>
                )}
                <p className="text-sm text-slate-500">
                  {s.address}, {s.city}
                </p>
              </div>
              <span className="whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                {t("assign.noDriver")}
              </span>
            </div>
            <div className="mt-3 flex gap-2">
              <Select
                aria-label={t("assign.chooseDriver")}
                value={choice[s.id] ?? ""}
                onChange={(e) => setChoice((c) => ({ ...c, [s.id]: e.target.value }))}
              >
                <option value="">{t("assign.chooseDriver")}</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.phone})
                  </option>
                ))}
              </Select>
              <Button onClick={() => assign(s.id)} loading={busyId === s.id}>
                {t("assign.assign")}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
