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
  const { state, reload, setData } = useLoad(async () => {
    const [shipments, drivers] = await Promise.all([api.listShipments("out_for_delivery"), api.listDrivers()]);
    return { shipments, drivers };
  });
  const [choice, setChoice] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  async function assign(shipmentId: number, currentDriverId: number | null) {
    const driverId = Number(choice[shipmentId] ?? currentDriverId ?? 0);
    if (!driverId) {
      toast.error(t("v.chooseDriver"));
      return;
    }
    setBusyId(shipmentId);
    try {
      const updated = await api.assignDriver(shipmentId, driverId);
      setData((d) => ({ ...d, shipments: d.shipments.map((s) => (s.id === shipmentId ? updated : s)) }));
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

  // Unassigned first
  const sorted = [...shipments].sort((a, b) => Number(!!a.driver_id) - Number(!!b.driver_id));

  return (
    <>
      {header}
      <div className="grid gap-3 sm:grid-cols-2">
        {sorted.map((s) => {
          const driver = driverName(s.driver_id, drivers);
          return (
          <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold">
                  #{s.id} · {customerName(s, t)}
                </p>
                <p className="text-sm text-slate-500">
                  {s.address}, {s.city}
                </p>
              </div>
              <span
                className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  driver ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                }`}
              >
                {driver ? t("assign.assigned") : t("assign.noDriver")}
              </span>
            </div>
            {driver && (
              <p className="mt-2 text-sm">
                {t("board.driver")} <strong>{driver}</strong>
              </p>
            )}
            <div className="mt-3 flex gap-2">
              <Select
                aria-label={t("assign.chooseDriver")}
                value={choice[s.id] ?? String(s.driver_id ?? "")}
                onChange={(e) => setChoice((c) => ({ ...c, [s.id]: e.target.value }))}
              >
                <option value="">{t("assign.chooseDriver")}</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.phone})
                  </option>
                ))}
              </Select>
              <Button onClick={() => assign(s.id, s.driver_id)} loading={busyId === s.id}>
                {s.driver_id ? t("assign.change") : t("assign.assign")}
              </Button>
            </div>
          </div>
          );
        })}
      </div>
    </>
  );
}
