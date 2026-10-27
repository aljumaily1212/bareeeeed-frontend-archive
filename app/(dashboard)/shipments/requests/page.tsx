"use client";

import { Fragment, useState } from "react";
import { toast } from "sonner";
import { Combine } from "lucide-react";
import { api, type Shipment } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { customerName } from "@/lib/display";
import { canMerge, mergeKey } from "@/lib/merge";
import { useLoad } from "@/lib/useLoad";
import { useWarehouse } from "@/lib/warehouses";
import { zoneName } from "@/lib/zones";
import { TableSkeleton } from "@/components/skeleton";
import { WarehouseNote } from "@/components/warehouse";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button, EmptyState, ErrorState, Input, PageHeader, money, shortDate } from "@/components/common";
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

export default function ShippingRequestsPage() {
  const { t, locale } = useT();
  const { state, reload, setData } = useLoad(() => api.listShipments("requested"));
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const { inWarehouse } = useWarehouse();
  // Merge: requests of the same customer to the same address can become one shipment (one box, one delivery fee).
  const [selected, setSelected] = useState<number[]>([]);
  const [confirmMerge, setConfirmMerge] = useState(false);
  const [merging, setMerging] = useState(false);

  async function merge(e: React.MouseEvent) {
    e.preventDefault(); // keep the dialog open until the request finishes
    setMerging(true);
    try {
      const merged = await api.mergeShipments(selected);
      // The merged shipment stays (updated); the others are gone.
      setData((d) => d.filter((s) => s.id === merged.id || !selected.includes(s.id)).map((s) => (s.id === merged.id ? merged : s)));
      toast.success(t("toast.merged", { id: merged.id }));
      setSelected([]);
      setConfirmMerge(false);
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setMerging(false);
    }
  }

  async function startPacking(id: number) {
    setBusyId(id);
    try {
      await api.updateShipmentStatus(id, "packing");
      setData((d) => d.filter((s) => s.id !== id));
      toast.success(t("toast.statusMoved", { id, status: t("status.packing") }));
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setBusyId(null);
    }
  }

  const header = (
    <PageHeader
      title={t("requests.title")}
      description={t("requests.description")}
      action={
        <Button variant="secondary" onClick={reload}>
          {t("common.refresh")}
        </Button>
      }
    />
  );

  if (state.status === "loading") return <>{header}<TableSkeleton cols={7} /></>;
  if (state.status === "error") return <>{header}<ErrorState message={errorText(state.error, t)} onRetry={reload} /></>;

  const q = search.trim().toLowerCase();
  // Only the requests going to the chosen warehouse's city.
  const mine = state.data.filter((s) => inWarehouse(s.city));
  const rows = mine.filter(
    (s) => !q || [String(s.id), customerName(s, t), s.customer_phone ?? "", s.city].some((v) => v.toLowerCase().includes(q)),
  );
  // How many requests share each customer + address: 2 or more can be merged.
  const sameBox = new Map<string, number>();
  for (const s of mine) sameBox.set(mergeKey(s), (sameBox.get(mergeKey(s)) ?? 0) + 1);
  const picked = state.data.filter((s) => selected.includes(s.id));
  const mergeOk = canMerge(picked);
  const toggle = (s: Shipment) => setSelected((list) => (list.includes(s.id) ? list.filter((id) => id !== s.id) : [...list, s.id]));

  return (
    <>
      {header}
      <WarehouseNote />
      <div className="mb-4 max-w-sm">
        <Input placeholder={t("common.search")} value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {/* Shown once something is ticked: merge the ticked requests into one box. */}
      {selected.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm">
          <span className="font-medium text-brand-800">{t("merge.selected", { n: selected.length })}</span>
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

      {mine.length === 0 ? (
        <EmptyState title={t("requests.empty")} description={t("requests.emptyHint")} />
      ) : rows.length === 0 ? (
        <EmptyState title={t("common.noResults")} description={t("common.noResultsFor", { q: search })} />
      ) : (
        <div className="overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-foreground/10">
          <Table>
            <TableHeader className="bg-muted/60">
              <TableRow className="[&>th]:px-4 [&>th]:text-start [&>th]:text-xs [&>th]:text-muted-foreground">
                <TableHead className="w-10" />
                <TableHead>#</TableHead>
                <TableHead>{t("requests.col.customer")}</TableHead>
                <TableHead>{t("requests.col.city")}</TableHead>
                <TableHead>{t("requests.col.weight")}</TableHead>
                <TableHead>{t("requests.col.price")}</TableHead>
                <TableHead>{t("requests.col.date")}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => (
                <Fragment key={s.id}>
                  <TableRow className="[&>td]:px-4 [&>td]:py-3" data-state={selected.includes(s.id) ? "selected" : undefined}>
                    <TableCell>
                      <input
                        type="checkbox"
                        className="size-4 accent-brand-600"
                        checked={selected.includes(s.id)}
                        onChange={() => toggle(s)}
                        aria-label={t("merge.select", { id: s.id })}
                      />
                    </TableCell>
                    <TableCell className="font-medium">
                      #{s.id}
                      {(sameBox.get(mergeKey(s)) ?? 0) > 1 && (
                        <span className="mt-1 block w-fit rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                          {t("merge.badge")}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {customerName(s, t)}
                      {s.customer_phone && (
                        <span className="block text-xs text-muted-foreground" dir="ltr">
                          {s.customer_phone}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {s.city}
                      {zoneName(s.zone, locale) && <span className="block text-xs text-muted-foreground">{zoneName(s.zone, locale)}</span>}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{t("common.kg", { n: s.total_weight_kg })}</TableCell>
                    <TableCell className="whitespace-nowrap" dir="ltr">{money(s.price, locale)}</TableCell>
                    <TableCell className="whitespace-nowrap text-slate-500">{shortDate(s.created_at, locale)}</TableCell>
                    <TableCell className="whitespace-nowrap text-end">
                      <Button variant="ghost" onClick={() => setOpenId(openId === s.id ? null : s.id)}>
                        {openId === s.id ? t("common.close") : t("common.open")}
                      </Button>
                      <Button onClick={() => startPacking(s.id)} loading={busyId === s.id}>
                        {t("requests.startPacking")}
                      </Button>
                    </TableCell>
                  </TableRow>
                  {openId === s.id && (
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableCell colSpan={8} className="px-4 py-3 whitespace-normal text-muted-foreground">
                        <span className="font-medium text-slate-800">{t("requests.address")}</span> {s.address}, {s.city}
                        <span className="mx-3 text-slate-300">|</span>
                        <span className="font-medium text-slate-800">{t("requests.packages")}</span>{" "}
                        {s.package_ids.map((id) => `#${id}`).join(", ")}
                        {!!s.merged_from?.length && (
                          <>
                            <span className="mx-3 text-slate-300">|</span>
                            {t("merge.from", { ids: s.merged_from.map((id) => `#${id}`).join(", ") })}
                          </>
                        )}
                        <span className="mx-3 text-slate-300">|</span>
                        <span className="font-medium text-brand-700">{t("box.oneHint")}</span>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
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
            <AlertDialogAction onClick={merge} disabled={merging}>
              {merging && <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
              {t("merge.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
