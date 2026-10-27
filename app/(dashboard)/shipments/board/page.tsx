"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Combine } from "lucide-react";
import { api, type Shipment, type ShipmentStatus, type User } from "@/lib/api";
import { customerName, driverName, statusLabel } from "@/lib/display";
import { errorText, useT } from "@/lib/i18n";
import { canMerge, mergeKey } from "@/lib/merge";
import { nextStaffStatus } from "@/lib/status";
import { useLoad } from "@/lib/useLoad";
import { slotLabel } from "@/lib/schedule";
import { useWarehouse } from "@/lib/warehouses";
import { zoneName } from "@/lib/zones";
import { BoxDialog } from "@/components/box-dialog";
import { BoardSkeleton } from "@/components/skeleton";
import { WarehouseNote } from "@/components/warehouse";
import { Arrow, Button, ErrorState, Input, PageHeader, StatusBadge, money } from "@/components/common";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// "requested" lives on the Shipping requests page, so the board starts at "packing".
const COLUMNS: ShipmentStatus[] = ["packing", "shipped", "arrived_in_iraq", "out_for_delivery", "delivered"];

export default function ShipmentBoardPage() {
  const { t, locale } = useT();
  // Drivers are loaded too, to show the driver name (a shipment only has driver_id).
  const { state, reload, setData } = useLoad(async () => {
    const [shipments, drivers] = await Promise.all([api.listShipments(), api.listDrivers()]);
    return { shipments, drivers };
  });
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  // Packing → shipped goes through the box dialog (one box per shipment).
  const [boxFor, setBoxFor] = useState<Shipment | null>(null);
  // Packing shipments of the same customer and address can be merged here too, then packed in one box.
  const [selected, setSelected] = useState<number[]>([]);
  const [confirmMerge, setConfirmMerge] = useState(false);
  const [merging, setMerging] = useState(false);
  const { inWarehouse } = useWarehouse();

  async function mergeAndPack(e: React.MouseEvent) {
    e.preventDefault(); // keep the dialog open until the request finishes
    setMerging(true);
    try {
      const merged = await api.mergeShipments(selected);
      setData((d) => ({
        ...d,
        shipments: d.shipments.filter((s) => s.id === merged.id || !selected.includes(s.id)).map((s) => (s.id === merged.id ? merged : s)),
      }));
      toast.success(t("toast.merged", { id: merged.id }));
      setSelected([]);
      setConfirmMerge(false);
      setBoxFor(merged); // straight on to packing the one box
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setMerging(false);
    }
  }

  async function moveForward(s: Shipment) {
    const to = nextStaffStatus(s.status);
    if (!to) return;
    setBusyId(s.id);
    try {
      const updated = await api.updateShipmentStatus(s.id, to);
      setData((d) => ({ ...d, shipments: d.shipments.map((x) => (x.id === s.id ? updated : x)) }));
      toast.success(t("toast.statusMoved", { id: s.id, status: statusLabel(to, s.city, t, locale) }));
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setBusyId(null);
    }
  }

  const header = (
    <PageHeader
      title={t("board.title")}
      description={t("board.description")}
      action={
        <Button variant="secondary" onClick={reload}>
          {t("common.refresh")}
        </Button>
      }
    />
  );

  if (state.status === "loading") return <>{header}<BoardSkeleton /></>;
  if (state.status === "error") return <>{header}<ErrorState message={errorText(state.error, t)} onRetry={reload} /></>;

  const q = search.trim().toLowerCase();
  const { drivers } = state.data;
  const items = state.data.shipments.filter(
    (s) => inWarehouse(s.city) && (!q || [String(s.id), customerName(s, t), s.customer_phone ?? "", s.city].some((v) => v.toLowerCase().includes(q))),
  );
  // Packing shipments that share a customer + address with another one can be ticked for merging.
  const packing = state.data.shipments.filter((s) => s.status === "packing" && inWarehouse(s.city));
  const groupSize = new Map<string, number>();
  for (const s of packing) groupSize.set(mergeKey(s), (groupSize.get(mergeKey(s)) ?? 0) + 1);
  const picked = state.data.shipments.filter((s) => selected.includes(s.id));
  const mergeOk = canMerge(picked);

  return (
    <>
      {header}
      <WarehouseNote />
      <div className="mb-4 max-w-sm">
        <Input placeholder={t("common.search")} value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {selected.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm">
          <span className="font-medium text-brand-900">{t("merge.selected", { n: selected.length })}</span>
          {!mergeOk && <span className="text-brand-700">{t("merge.invalid")}</span>}
          <span className="ms-auto flex gap-2">
            <Button variant="ghost" onClick={() => setSelected([])}>
              {t("common.cancel")}
            </Button>
            <Button onClick={() => setConfirmMerge(true)} disabled={!mergeOk}>
              <Combine className="size-4" aria-hidden />
              {t("merge.button")}
            </Button>
          </span>
        </div>
      )}

      <div className="-mx-4 overflow-x-auto px-4 pb-2">
        <div className="grid min-w-[1000px] grid-cols-5 gap-3">
          {COLUMNS.map((col) => {
            const cards = items.filter((s) => s.status === col);
            return (
              <section key={col} className="rounded-xl bg-slate-100 p-3">
                <h2 className="mb-3 flex items-center justify-between text-sm font-semibold text-slate-700">
                  {t(`status.${col}`)}
                  <span className="rounded-full bg-white px-2 text-xs text-slate-500">{cards.length}</span>
                </h2>
                <div className="space-y-2">
                  {cards.length === 0 && <p className="py-6 text-center text-xs text-slate-400">{t("common.empty")}</p>}
                  {cards.map((s) => (
                    <BoardCard
                      key={s.id}
                      shipment={s}
                      drivers={drivers}
                      busy={busyId === s.id}
                      onMove={() => (s.status === "packing" ? setBoxFor(s) : moveForward(s))}
                      mergeable={s.status === "packing" && (groupSize.get(mergeKey(s)) ?? 0) > 1}
                      selected={selected.includes(s.id)}
                      onSelect={() => setSelected((list) => (list.includes(s.id) ? list.filter((id) => id !== s.id) : [...list, s.id]))}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
      {boxFor && (
        <BoxDialog
          shipment={boxFor}
          onClose={() => setBoxFor(null)}
          onShipped={(updated) => setData((d) => ({ ...d, shipments: d.shipments.map((x) => (x.id === updated.id ? updated : x)) }))}
        />
      )}

      <AlertDialog open={confirmMerge} onOpenChange={(o) => !merging && setConfirmMerge(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("merge.confirmTitle", { n: selected.length })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("merge.confirmText", {
                ids: picked.map((s) => `#${s.id}`).join(", "),
                kg: Math.round(picked.reduce((sum, s) => sum + s.total_weight_kg, 0) * 100) / 100,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={merging}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={mergeAndPack} disabled={merging}>
              {merging && <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
              {t("merge.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function BoardCard({
  shipment: s,
  drivers,
  busy,
  onMove,
  mergeable,
  selected,
  onSelect,
}: {
  shipment: Shipment;
  drivers: User[];
  busy: boolean;
  onMove: () => void;
  /** Packing and shares a customer + address with another packing shipment. */
  mergeable: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const { t, locale } = useT();
  const to = nextStaffStatus(s.status);
  const driver = driverName(s.driver_id, drivers);
  return (
    <article className={`rounded-lg border bg-white p-3 text-sm shadow-sm ${selected ? "border-brand-400 ring-2 ring-brand-100" : "border-slate-200"}`}>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-semibold">
          {mergeable && (
            <input type="checkbox" className="size-4 accent-brand-600" checked={selected} onChange={onSelect} aria-label={t("merge.select", { id: s.id })} />
          )}
          #{s.id}
        </span>
        <StatusBadge status={s.status} city={s.city} />
      </div>
      <p className="mt-2 text-slate-700">{customerName(s, t)}</p>
      {mergeable && <p className="mt-1 w-fit rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-medium text-brand-700">{t("merge.badge")}</p>}
      {!!s.merged_from?.length && (
        <p className="mt-1 text-[11px] text-slate-500">{t("merge.from", { ids: s.merged_from.map((id) => `#${id}`).join(", ") })}</p>
      )}
      <p className="text-xs text-slate-500">
        {s.city}
        {zoneName(s.zone, locale) && ` (${zoneName(s.zone, locale)})`} · {t("common.kg", { n: s.total_weight_kg })} · <span dir="ltr">{money(s.price, locale)}</span>
      </p>
      {s.box_size && (
        <p className="mt-1 text-xs text-slate-500">
          {t("box.one")}: {t("common.kg", { n: s.box_weight_kg ?? 0 })} · <span dir="ltr">{s.box_size}</span>
        </p>
      )}
      {(s.status === "arrived_in_iraq" || s.status === "out_for_delivery") && s.delivery_date && (
        <p className="mt-1 text-xs font-medium text-brand-700">{slotLabel(s.delivery_date, s.delivery_shift, t, locale)}</p>
      )}

      {s.status === "arrived_in_iraq" && s.redelivery_needed ? (
        <p className="mt-3 text-xs text-slate-500">{t("redelivery.waiting")}</p>
      ) : s.status === "arrived_in_iraq" ? (
        // Assigning a driver is what sends it out for delivery (done on the Assign driver page).
        <Link href={`/shipments/assign?id=${s.id}`} replace className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline">
          {t("board.assignDriver")} <Arrow />
        </Link>
      ) : s.status === "out_for_delivery" && s.failure_pending ? (
        <Link
          href="/deliveries/failures"
          replace
          className="mt-3 block rounded-md bg-amber-50 px-2 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
        >
          {t("board.failurePending")} <Arrow />
        </Link>
      ) : s.status === "out_for_delivery" ? (
        <p className="mt-3 text-xs text-slate-600">
          {driver && (
            <>
              {t("board.driver")} <strong>{driver}</strong>
              <br />
            </>
          )}
          <span className="font-medium text-emerald-700">{t("payment.collect", { amount: money(s.price, locale) })}</span>
          <br />
          <span className="text-slate-400">{t("board.driverMarks")}</span>
        </p>
      ) : (
        to && (
          <Button variant="secondary" className="mt-3 w-full !px-2 !py-1.5 text-xs" loading={busy} onClick={onMove}>
            {s.status === "packing" ? t("box.button") : t("board.moveTo", { status: statusLabel(to, s.city, t, locale) })} <Arrow />
          </Button>
        )
      )}
    </article>
  );
}
