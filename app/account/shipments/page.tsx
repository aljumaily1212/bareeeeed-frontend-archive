"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, CircleAlert, RotateCcw, Warehouse as WarehouseIcon } from "lucide-react";
import { toast } from "sonner";
import { api, type MyShipment, type Package, type Shipment, type ShipmentStatus, type TimelineEntry } from "@/lib/api";
import { amountDue, statusLabel } from "@/lib/display";
import { errorText, useT, type Locale, type TFunction } from "@/lib/i18n";
import { SHIFTS, slotLabel } from "@/lib/schedule";
import { STATUS_FLOW } from "@/lib/status";
import { HUB_WAREHOUSE, WAREHOUSES, atOwnWarehouse, warehouseForCity, warehouseName } from "@/lib/warehouses";
import { cn } from "@/lib/utils";
import { useLoad } from "@/lib/useLoad";
import { PackageInfo } from "@/components/account";
import { SchedulePicker } from "@/components/schedule";
import { CardsSkeleton } from "@/components/skeleton";
import { Button, EmptyState, ErrorState, LiveBadge, PageHeader, StatusBadge, dateTime, money, shortDate } from "@/components/common";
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

/** Live tracking: the list refreshes itself in the background every 20 seconds and when the tab is opened again. */
const REFRESH_MS = 20_000;

/** Tabs on top of the list; the home page cards open the page on a tab with ?show=active or ?show=delivered. */
const FILTERS = ["all", "active", "delivered"] as const;
type Filter = (typeof FILTERS)[number];

// useSearchParams needs a Suspense boundary around the page.
export default function MyShipmentsPage() {
  return (
    <Suspense>
      <MyShipments />
    </Suspense>
  );
}

/** The customer's shipments with their tracking timeline (like the Track tab in the app). */
function MyShipments() {
  const { t, locale } = useT();
  const router = useRouter();
  const show = useSearchParams().get("show");
  const filter: Filter = FILTERS.includes(show as Filter) ? (show as Filter) : "all";
  // Packages too, so each shipment shows the photos of what is inside it.
  const { state, reload, updatedAt, setData } = useLoad(
    async () => {
      const [shipments, packages] = await Promise.all([api.myShipments(), api.myPackages()]);
      return { shipments, packages };
    },
    "",
    { every: REFRESH_MS },
  );
  const shipments = state.status === "success" ? state.data.shipments : null;

  // Tell the customer when a refresh brings news: a new status, the shipment reached its city, or the delivery code.
  const seen = useRef<Map<number, { status: ShipmentStatus; code: string | null; there: boolean }> | null>(null);
  useEffect(() => {
    if (!shipments) return;
    const before = seen.current;
    if (before) {
      for (const s of shipments) {
        const old = before.get(s.id);
        if (!old) continue;
        const there = atOwnWarehouse(s);
        const warehouse = warehouseForCity(s.city);
        if (s.delivery_code && !old.code) toast.success(t("toast.codeReady", { id: s.id, code: s.delivery_code }));
        else if (s.status !== old.status) toast.success(t("toast.statusMoved", { id: s.id, status: statusLabel(s.status, s.current_warehouse, t, locale, false, s.city) }));
        else if (there && !old.there && warehouse) toast.success(t("toast.reachedCity", { id: s.id, warehouse: warehouseName(warehouse, locale) }));
      }
    }
    seen.current = new Map(shipments.map((s) => [s.id, { status: s.status, code: s.delivery_code, there: atOwnWarehouse(s) }]));
  }, [shipments, t, locale]);

  const header = (
    <PageHeader
      title={t("account.shipments.title")}
      description={t("account.shipments.description")}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <LiveBadge updatedAt={updatedAt} />
          <Button variant="secondary" onClick={reload}>
            {t("common.refresh")}
          </Button>
        </div>
      }
    />
  );

  if (state.status === "loading") return <>{header}<CardsSkeleton count={2} /></>;
  if (state.status === "error") return <>{header}<ErrorState message={errorText(state.error, t)} onRetry={reload} /></>;
  if (state.data.shipments.length === 0) {
    return (
      <>
        {header}
        <EmptyState title={t("account.shipments.empty")} description={t("account.shipments.emptyHint")} />
      </>
    );
  }

  const packages = new Map(state.data.packages.map((p) => [p.id, p]));
  const shown = state.data.shipments.filter((s) =>
    filter === "all" ? true : filter === "delivered" ? s.status === "delivered" : s.status !== "delivered",
  );

  return (
    <>
      {header}
      <div className="mb-4 flex w-fit flex-wrap gap-1 rounded-lg bg-muted p-1" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => router.replace(f === "all" ? "/account/shipments" : `/account/shipments?show=${f}`, { scroll: false })}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              filter === f ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(`account.shipments.filter.${f}`)}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState title={t("account.shipments.filterEmpty")} description={t("account.shipments.emptyHint")} />
      ) : (
        <div className="space-y-4">
          {shown.map((s) => (
            <ShipmentCard
              key={s.id}
              shipment={s}
              packages={s.package_ids.map((id) => packages.get(id)).filter((p) => p !== undefined)}
              // The API answers with the shipment only (no timeline), so it is merged into the one we have.
              onChange={(updated) => setData((d) => ({ ...d, shipments: d.shipments.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)) }))}
            />
          ))}
        </div>
      )}
    </>
  );
}

function ShipmentCard({ shipment: s, packages, onChange }: { shipment: MyShipment; packages: Package[]; onChange: (s: Shipment) => void }) {
  const { t, locale } = useT();
  // Statuses not reached yet are shown greyed after the real history.
  const step = STATUS_FLOW.indexOf(s.status);
  const upcoming = STATUS_FLOW.slice(step + 1);
  const progress = Math.round((step / (STATUS_FLOW.length - 1)) * 100);
  const warehouse = warehouseForCity(s.city);

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">
            #{s.id} · {s.city}
          </p>
          <p className="text-sm text-slate-500">{s.address}</p>
          {warehouse && (
            <p className="flex items-center gap-1 text-sm text-slate-500">
              <WarehouseIcon className="size-3.5" aria-hidden />
              {t("warehouse.forShipment", { name: warehouseName(warehouse, locale), area: warehouse.area[locale] })}
            </p>
          )}
          <p className="text-sm text-slate-500">
            {t("common.kg", { n: s.total_weight_kg })} · <span dir="ltr">{money(amountDue(s), locale)}</span> · {shortDate(s.created_at, locale)}
          </p>
          {s.status !== "delivered" && <p className="text-xs text-slate-500">{t("payment.cashOnDelivery")}</p>}
          {!!s.extra_fees && (
            <p className="text-xs text-amber-700">
              {t("redelivery.included", { fee: money(s.extra_fees, locale) })}
            </p>
          )}
        </div>
        <StatusBadge status={s.status} warehouse={s.current_warehouse} city={s.city} />
      </div>

      {!!s.merged_from?.length && (
        <p className="mt-4 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">
          {t("merge.notice", { ids: s.merged_from.map((id) => `#${id}`).join(", "), id: s.id })}
        </p>
      )}
      {s.redelivery_needed && <RedeliveryBox shipment={s} onDone={onChange} />}
      {s.status === "arrived_in_iraq" && !s.redelivery_needed && <SchedulePicker shipment={s} onDone={onChange} />}

      {/* What is inside: each package with its photo, weight and size. */}
      <p className="mt-4 text-xs font-medium text-slate-500">
        {t("account.shipments.packages")}
        {s.box_size && (
          <span className="ms-2 rounded-full bg-brand-50 px-2 py-0.5 text-brand-700">
            {t("box.one")}: {t("common.kg", { n: s.box_weight_kg ?? 0 })} · <span dir="ltr">{s.box_size}</span>
          </span>
        )}
      </p>
      {packages.length > 0 ? (
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {packages.map((p) => (
            <li key={p.id} className="rounded-lg border border-slate-200 p-2">
              <PackageInfo pkg={p} showStatus={false} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">{s.package_ids.map((id) => `#${id}`).join(", ")}</p>
      )}

      {/* How far along the 6 steps the shipment is; the width animates when a refresh moves it. */}
      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-label={statusLabel(s.status, s.current_warehouse, t, locale, false, s.city)}
      >
        <div className="h-full rounded-full bg-brand-600 transition-all duration-700" style={{ width: `${Math.max(progress, 4)}%` }} />
      </div>

      {/* Shown only while out for delivery: the customer tells this code to the driver. */}
      {s.delivery_code && (
        <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50 p-4 text-center">
          <p className="text-sm font-medium text-brand-700">{t("account.code.title")}</p>
          <p dir="ltr" className="my-1 font-mono text-4xl font-bold tracking-[0.3em] text-brand-800">
            {s.delivery_code}
          </p>
          <p className="text-xs text-brand-700">{t("account.code.hint")}</p>
          <p className="mt-3 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-800">
            {t("payment.payDriver", { amount: money(amountDue(s), locale) })}
          </p>
        </div>
      )}

      <ol className="mt-5 space-y-3">
        {s.timeline.map((e, i) => {
          const failed = e.event === "delivery_failed";
          const text = eventText(e, t, locale);
          if (!text) return null;
          return (
            <li key={i} className="flex gap-3">
              <span
                className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
                  failed ? "bg-red-100 text-red-600" : "bg-brand-600 text-white"
                }`}
              >
                {failed ? <CircleAlert className="size-3.5" aria-hidden /> : <Check className="size-3.5" aria-hidden />}
              </span>
              <div className="text-sm">
                <p className={`font-medium ${failed ? "text-red-700" : "text-slate-800"}`}>{text}</p>
                {noteText(e, t, locale) && <p className="text-slate-500">{noteText(e, t, locale)}</p>}
                <p className="text-xs text-slate-400">{dateTime(e.at, locale)}</p>
              </div>
            </li>
          );
        })}
        {upcoming.map((status) => (
          <li key={status} className="flex gap-3 opacity-50">
            <span className="mt-0.5 size-5 shrink-0 rounded-full border-2 border-slate-300" aria-hidden />
            <p className="text-sm text-slate-500">{statusLabel(status, HUB_WAREHOUSE, t, locale)}</p>
          </li>
        ))}
      </ol>
    </article>
  );
}

/** One step of the tracking history in words (null for a step the customer doesn't need to see). */
function eventText(e: TimelineEntry, t: TFunction, locale: Locale) {
  switch (e.event) {
    case "delivery_failed":
      return t("account.failed", { reason: t(`fail.${e.reason ?? "other"}`) });
    case "warehouse_transfer":
      return t("tracking.transfer", { warehouse: WAREHOUSES.find((w) => w.id === e.warehouse?.toLowerCase())?.name[locale] ?? e.warehouse ?? "" });
    case "delivery_scheduled":
      return t("tracking.scheduled");
    case "redelivery_requested":
      return t("tracking.redelivery");
    case "shipments_merged":
      return t("tracking.merged");
    case "status_changed":
      return e.status ? statusLabel(e.status, HUB_WAREHOUSE, t, locale) : null;
    default:
      // The driver's "couldn't deliver" request and staff's answer stay between them.
      return null;
  }
}

/**
 * The small line under a tracking step. The API writes some notes for itself in English ("morning 2026-10-30",
 * "Merged #25"): the time is shown in words, the merge is already explained in the box above. Other notes
 * (the driver's words after a failed delivery) are shown as they are.
 */
function noteText(e: TimelineEntry, t: TFunction, locale: Locale) {
  if (!e.note) return null;
  if (e.event === "delivery_scheduled") {
    const [shift, date] = e.note.split(" ");
    return SHIFTS.includes(shift as (typeof SHIFTS)[number]) ? slotLabel(date, shift as (typeof SHIFTS)[number], t, locale) : null;
  }
  if (e.event === "shipments_merged") return null;
  return e.note;
}

/** After a failed delivery: ask for another one. It costs an extra fee, shown before confirming. */
function RedeliveryBox({ shipment: s, onDone }: { shipment: MyShipment; onDone: (s: Shipment) => void }) {
  const { t, locale } = useT();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const fee = s.redelivery_fee ?? 0;

  async function confirm(e: React.MouseEvent) {
    e.preventDefault(); // keep the dialog open until the request finishes
    setSending(true);
    try {
      onDone(await api.requestRedelivery(s.id));
      toast.success(t("toast.redeliveryRequested", { id: s.id }));
      setOpen(false);
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
      <p className="font-medium text-amber-900">{t("redelivery.title")}</p>
      <p className="mt-1 text-sm text-amber-800">{t("redelivery.text", { fee: money(fee, locale) })}</p>
      <Button className="mt-3" onClick={() => setOpen(true)}>
        <RotateCcw className="size-4" aria-hidden />
        {t("redelivery.button")}
      </Button>

      <AlertDialog open={open} onOpenChange={(o) => !sending && setOpen(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("redelivery.confirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("redelivery.confirmText", { fee: money(fee, locale), total: money(amountDue(s) + fee, locale) })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={sending}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirm} disabled={sending}>
              {sending && <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
              {t("redelivery.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
