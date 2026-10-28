"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CalendarClock, ExternalLink, MapPin } from "lucide-react";
import { api, type Shipment } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { amountDue, customerName, driverName } from "@/lib/display";
import { useLoad } from "@/lib/useLoad";
import { statusLabel } from "@/lib/display";
import { mapLink } from "@/lib/geo";
import { slotKey, slotLabel } from "@/lib/schedule";
import { HUB_WAREHOUSE, WAREHOUSES, atOwnWarehouse, useWarehouse, warehouseForCity, warehouseName } from "@/lib/warehouses";
import { ZONES, zoneLabel, zonesOf } from "@/lib/zones";
import { CardsSkeleton } from "@/components/skeleton";
import { ScheduleCapacity, SlotForm } from "@/components/schedule";
import { WarehouseNote } from "@/components/warehouse";
import { Button, EmptyState, ErrorState, PageHeader, Select, money } from "@/components/common";

// useSearchParams needs a Suspense boundary around the page.
export default function AssignDriverPage() {
  return (
    <Suspense>
      <AssignDriver />
    </Suspense>
  );
}

function AssignDriver() {
  const { t, locale } = useT();
  const router = useRouter();
  // Opened from the board with ?id=N: show only that shipment.
  const onlyId = Number(useSearchParams().get("id")) || null;
  const { inWarehouse, current } = useWarehouse();
  // Shipments that arrived in Iraq wait here for a driver. Assigning one sends the shipment
  // out for delivery, so it leaves this list. A failed delivery comes back here.
  const { state, reload, setData } = useLoad(async () => {
    const [shipments, drivers] = await Promise.all([api.listShipments("arrived_in_iraq"), api.listDrivers()]);
    return { shipments, drivers };
  });
  const [choice, setChoice] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  // Staff can pick the delivery time for a customer (for example over the phone).
  const [slotFor, setSlotFor] = useState<number | null>(null);

  function replace(updated: Shipment) {
    setData((d) => ({ ...d, shipments: d.shipments.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)) }));
  }

  async function setZone(shipmentId: number, zone: string) {
    try {
      const updated = await api.setShipmentZone(shipmentId, zone);
      setData((d) => ({ ...d, shipments: d.shipments.map((s) => (s.id === shipmentId ? { ...s, zone: updated.zone } : s)) }));
      setChoice((c) => ({ ...c, [shipmentId]: "" })); // another zone has other drivers
    } catch (err) {
      toast.error(errorText(err, t));
    }
  }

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
      // Came from the board for this one shipment: go back to the board.
      if (onlyId) router.replace("/shipments/board");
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

  const { drivers } = state.data;
  // One shipment opened from the board, or every shipment of the chosen warehouse.
  const shipments = onlyId
    ? state.data.shipments.filter((s) => s.id === onlyId)
    : state.data.shipments.filter((s) => inWarehouse(s.city)).sort((a, b) => slotKey(a.delivery_date, a.delivery_shift).localeCompare(slotKey(b.delivery_date, b.delivery_shift)));
  const showAll = onlyId && (
    <Link href="/shipments/assign" replace className="text-sm font-medium text-brand-600 hover:underline">
      {t("assign.showAll")}
    </Link>
  );
  if (shipments.length === 0) {
    return (
      <>
        {header}
        {!onlyId && <WarehouseNote />}
        <EmptyState title={t("assign.empty")} description={t("assign.emptyHint")} />
        {showAll && <p className="mt-4 text-center">{showAll}</p>}
      </>
    );
  }

  // Shipments grouped by zone (in the order of ZONES); ones without a known zone come last.
  const groups = [...ZONES.map((z) => z.id), null]
    .map((zone) => ({ zone, list: shipments.filter((s) => (zone ? s.zone === zone : !ZONES.some((z) => z.id === s.zone))) }))
    .filter((g) => g.list.length > 0);

  return (
    <>
      {header}
      {!onlyId && <WarehouseNote />}
      {!onlyId && <ScheduleCapacity city={(current ?? WAREHOUSES.find((w) => w.id === HUB_WAREHOUSE)!).city} />}
      {showAll && (
        <p className="mb-4 flex flex-wrap items-center gap-3 text-sm text-slate-500">
          {t("assign.onlyOne", { id: onlyId })} {showAll}
        </p>
      )}
      {/* Separated by zone: one group per zone, so a driver can take one area at a time. */}
      {groups.map(({ zone, list }) => (
        <section key={zone ?? "none"} className="mb-6">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <MapPin className="size-4 text-brand-600" aria-hidden />
            {zone ? zoneLabel(ZONES.find((z) => z.id === zone)!, locale) : t("zones.none")}
            <span className="rounded-full bg-slate-100 px-2 text-xs text-slate-500">{list.length}</span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {list.map((s) => {
              const slot = slotLabel(s.delivery_date, s.delivery_shift, t, locale);
              const zoneDrivers = drivers.filter((d) => s.zone && d.zone === s.zone);
              const warehouse = warehouseForCity(s.city);
              // A shipment for another city is moved from Baghdad to its city's warehouse first (on the board).
              const notThere = !atOwnWarehouse(s);
              return (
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
                      {s.latitude != null && s.longitude != null && (
                        <a
                          href={mapLink({ latitude: s.latitude, longitude: s.longitude })}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"
                        >
                          <ExternalLink className="size-3.5" aria-hidden />
                          {t("map.open")}
                        </a>
                      )}
                      <p className="text-sm font-medium text-slate-700">{statusLabel(s.status, s.current_warehouse, t, locale, true)}</p>
                      <p className="text-sm text-emerald-700">{t("payment.collect", { amount: money(amountDue(s), locale) })}</p>
                      <p className={`mt-1 text-sm font-medium ${slot ? "text-brand-700" : "text-amber-700"}`}>
                        {slot ?? t("schedule.none")}
                      </p>
                    </div>
                    <span className="whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                      {t(s.redelivery_needed ? "redelivery.waiting" : s.extra_fees ? "redelivery.badge" : "assign.noDriver")}
                    </span>
                  </div>
                  {/* The shipment's zone: Baghdad is split in two (set by staff); other cities are one zone. */}
                  {(zonesOf(s.city).length > 1 || !s.zone) && (
                    <label className="mt-3 flex items-center gap-2 text-sm">
                      <span className="shrink-0 text-slate-500">{t("zones.shipment")}</span>
                      <Select value={s.zone ?? ""} onChange={(e) => e.target.value && setZone(s.id, e.target.value)}>
                        <option value="">{t("zones.choose")}</option>
                        {zonesOf(s.city).map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.name[locale]}
                          </option>
                        ))}
                      </Select>
                    </label>
                  )}
                  {/* No time yet: staff can set it for the customer (once it is in its city's warehouse). */}
                  {!s.redelivery_needed && !notThere && (slotFor === s.id ? (
                    <SlotForm
                      shipment={s}
                      save={(date, shift) => api.setDeliverySlot(s.id, date, shift)}
                      onDone={(updated) => (replace(updated), setSlotFor(null))}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSlotFor(s.id)}
                      className="mt-3 flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline"
                    >
                      <CalendarClock className="size-4" aria-hidden />
                      {t(slot ? "schedule.change" : "schedule.staffSet")}
                    </button>
                  ))}
                  {s.redelivery_needed || notThere || !slot || !s.zone || zoneDrivers.length === 0 ? (
                    <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">
                      {s.redelivery_needed
                        ? t("redelivery.waitingHint")
                        : notThere
                          ? t("assign.transferFirst", { warehouse: warehouse ? warehouseName(warehouse, locale) : s.city })
                          : !slot
                            ? t("schedule.noneHint")
                            : !s.zone
                              ? t("zones.pickFirst")
                              : t("zones.noDriver")}
                    </p>
                  ) : (
                    <div className="mt-3 flex gap-2">
                      <Select
                        aria-label={t("assign.chooseDriver")}
                        value={choice[s.id] ?? ""}
                        onChange={(e) => setChoice((c) => ({ ...c, [s.id]: e.target.value }))}
                      >
                        <option value="">{t("assign.chooseDriver")}</option>
                        {zoneDrivers.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.phone})
                          </option>
                        ))}
                      </Select>
                      <Button onClick={() => assign(s.id)} loading={busyId === s.id}>
                        {t("assign.assign")}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
