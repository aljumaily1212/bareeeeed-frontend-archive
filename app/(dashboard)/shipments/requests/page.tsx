"use client";

import { Fragment, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { customerName } from "@/lib/display";
import { useLoad } from "@/lib/useLoad";
import { useWarehouse } from "@/lib/warehouses";
import { zoneName } from "@/lib/zones";
import { TableSkeleton } from "@/components/skeleton";
import { WarehouseNote } from "@/components/warehouse";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button, EmptyState, ErrorState, Input, PageHeader, money, shortDate } from "@/components/common";

export default function ShippingRequestsPage() {
  const { t, locale } = useT();
  const { state, reload, setData } = useLoad(() => api.listShipments("requested"));
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const { inWarehouse } = useWarehouse();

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

  return (
    <>
      {header}
      <WarehouseNote />
      <div className="mb-4 max-w-sm">
        <Input placeholder={t("common.search")} value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {mine.length === 0 ? (
        <EmptyState title={t("requests.empty")} description={t("requests.emptyHint")} />
      ) : rows.length === 0 ? (
        <EmptyState title={t("common.noResults")} description={t("common.noResultsFor", { q: search })} />
      ) : (
        <div className="overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-foreground/10">
          <Table>
            <TableHeader className="bg-muted/60">
              <TableRow className="[&>th]:px-4 [&>th]:text-start [&>th]:text-xs [&>th]:text-muted-foreground">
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
                  <TableRow className="[&>td]:px-4 [&>td]:py-3">
                    <TableCell className="font-medium">#{s.id}</TableCell>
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
                      <TableCell colSpan={7} className="px-4 py-3 whitespace-normal text-muted-foreground">
                        <span className="font-medium text-slate-800">{t("requests.address")}</span> {s.address}, {s.city}
                        <span className="mx-3 text-slate-300">|</span>
                        <span className="font-medium text-slate-800">{t("requests.packages")}</span>{" "}
                        {s.package_ids.map((id) => `#${id}`).join(", ")}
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
    </>
  );
}
