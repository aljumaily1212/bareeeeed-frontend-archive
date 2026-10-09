"use client";

import { Fragment, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { customerName } from "@/lib/display";
import { useLoad } from "@/lib/useLoad";
import { TableSkeleton } from "@/components/skeleton";
import { Button, EmptyState, ErrorState, Input, PageHeader, money, shortDate } from "@/components/ui";

export default function ShippingRequestsPage() {
  const { t, locale } = useT();
  const { state, reload, setData } = useLoad(() => api.listShipments("requested"));
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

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
  const rows = state.data.filter(
    (s) => !q || [String(s.id), customerName(s, t), s.city].some((v) => v.toLowerCase().includes(q)),
  );

  return (
    <>
      {header}
      <div className="mb-4 max-w-sm">
        <Input placeholder={t("common.search")} value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {state.data.length === 0 ? (
        <EmptyState title={t("requests.empty")} description={t("requests.emptyHint")} />
      ) : rows.length === 0 ? (
        <EmptyState title={t("common.noResults")} description={t("common.noResultsFor", { q: search })} />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:font-medium">
                <th>#</th>
                <th>{t("requests.col.customer")}</th>
                <th>{t("requests.col.city")}</th>
                <th>{t("requests.col.weight")}</th>
                <th>{t("requests.col.price")}</th>
                <th>{t("requests.col.date")}</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((s) => (
                <Fragment key={s.id}>
                  <tr className="hover:bg-slate-50 [&>td]:px-4 [&>td]:py-3">
                    <td className="font-medium">#{s.id}</td>
                    <td>{customerName(s, t)}</td>
                    <td>{s.city}</td>
                    <td className="whitespace-nowrap">{t("common.kg", { n: s.total_weight_kg })}</td>
                    <td className="whitespace-nowrap" dir="ltr">{money(s.price, locale)}</td>
                    <td className="whitespace-nowrap text-slate-500">{shortDate(s.created_at, locale)}</td>
                    <td className="whitespace-nowrap text-end">
                      <Button variant="ghost" onClick={() => setOpenId(openId === s.id ? null : s.id)}>
                        {openId === s.id ? t("common.close") : t("common.open")}
                      </Button>
                      <Button onClick={() => startPacking(s.id)} loading={busyId === s.id}>
                        {t("requests.startPacking")}
                      </Button>
                    </td>
                  </tr>
                  {openId === s.id && (
                    <tr className="bg-slate-50">
                      <td colSpan={7} className="px-4 py-3 text-slate-600">
                        <span className="font-medium text-slate-800">{t("requests.address")}</span> {s.address}, {s.city}
                        <span className="mx-3 text-slate-300">|</span>
                        <span className="font-medium text-slate-800">{t("requests.packages")}</span>{" "}
                        {s.package_ids.map((id) => `#${id}`).join(", ")}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
