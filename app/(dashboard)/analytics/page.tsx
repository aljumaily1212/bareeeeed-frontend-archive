"use client";

import { useState } from "react";
import { Banknote, CircleCheck, Package, Scale, Truck, Warehouse } from "lucide-react";
import { api } from "@/lib/api";
import { byCity, byStatus, periodStart, shipmentsOverTime, summarize, topCustomers, userCounts, type Period } from "@/lib/analytics";
import { cityName } from "@/lib/display";
import { errorText, useT, type Locale } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { useWarehouse } from "@/lib/warehouses";
import { WarehouseNote } from "@/components/warehouse";
import { CardsSkeleton } from "@/components/skeleton";
import { BarList, ColumnChart, StatTile } from "@/components/charts";
import { Button, ErrorState, PageHeader, money } from "@/components/common";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const PERIODS: Period[] = [7, 30, 90, "all"];

const dayLabel = (ms: number, locale: Locale) =>
  new Date(ms).toLocaleDateString(locale === "ar" ? "ar-IQ-u-nu-latn" : "en-GB", { day: "numeric", month: "short" });

/** Analytics for staff: revenue, shipments, cities, statuses and customers, from the live API data. */
export default function AnalyticsPage() {
  const { t, locale } = useT();
  const [period, setPeriod] = useState<Period>(30);
  const { current, inWarehouse } = useWarehouse();
  const { state, reload } = useLoad(async () => {
    const [shipments, packages, users, rates] = await Promise.all([
      api.listShipments(),
      api.listPackages(),
      api.listUsers(),
      api.getRates(),
    ]);
    return { shipments, packages, users, rates };
  });

  const header = (
    <PageHeader
      title={t("analytics.title")}
      description={t("analytics.description")}
      action={
        <Button variant="secondary" onClick={reload}>
          {t("common.refresh")}
        </Button>
      }
    />
  );

  if (state.status === "loading") return <>{header}<CardsSkeleton count={6} /></>;
  if (state.status === "error") return <>{header}<ErrorState message={errorText(state.error, t)} onRetry={reload} /></>;

  const { users, rates } = state.data;
  // A chosen warehouse limits everything to its city: its shipments, and the packages inside them
  // (packages not shipped yet are still in the US warehouse, so they belong to no Iraq warehouse).
  const shipments = state.data.shipments.filter((s) => inWarehouse(s.city));
  const shippedIds = new Set(shipments.flatMap((s) => s.package_ids));
  const packages = current ? state.data.packages.filter((p) => shippedIds.has(p.id)) : state.data.packages;
  const start = periodStart(period);
  const sum = summarize(shipments, packages, start);
  const buckets = shipmentsOverTime(shipments, period);
  const statuses = byStatus(shipments, start);
  const cities = byCity(shipments, start);
  const top = topCustomers(shipments, start);
  const accounts = userCounts(users);
  const cityLabel = (city: string) => {
    const rate = rates.find((r) => r.city === city);
    return rate ? cityName(rate, locale) : city;
  };

  return (
    <>
      {header}
      <WarehouseNote />

      {/* Period filter: one row above everything it changes. */}
      <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label={t("analytics.period")}>
        <span className="text-sm text-slate-500">{t("analytics.period")}:</span>
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPeriod(p)}
            aria-pressed={period === p}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              period === p ? "bg-brand-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            {t(`analytics.period.${p}`)}
          </button>
        ))}
      </div>

      {/* Headline numbers */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatTile icon={Banknote} label={t("analytics.revenue")} value={money(sum.revenue, locale)} note={t("analytics.revenueNote")} />
        <StatTile icon={Truck} label={t("analytics.shipments")} value={String(sum.shipments)} note={t("analytics.shipmentsNote")} />
        <StatTile icon={Banknote} label={t("analytics.avgPrice")} value={money(sum.avgPrice, locale)} />
        <StatTile icon={Scale} label={t("analytics.weight")} value={t("common.kg", { n: sum.weightKg })} />
        <StatTile
          icon={CircleCheck}
          label={t("analytics.deliveredRate")}
          value={`${sum.deliveredRate}%`}
          note={t("analytics.deliveredNote", { n: sum.delivered, total: sum.shipments })}
        />
        <StatTile
          icon={Warehouse}
          label={t("analytics.waiting")}
          value={String(sum.waitingPackages)}
          note={t("analytics.waitingNote", { n: sum.packagesArrived })}
        />
      </div>

      {/* Over time */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="font-semibold">{t("analytics.overTime")}</h2>
          <span className="text-xs text-slate-400">{buckets[0]?.unit === "week" ? t("analytics.perWeek") : t("analytics.perDay")}</span>
        </div>
        <ColumnChart
          title={t("analytics.overTime")}
          columns={buckets.map((b) => {
            const date = b.unit === "week" ? t("analytics.weekOf", { date: dayLabel(b.start, locale) }) : dayLabel(b.start, locale);
            return {
              key: b.start,
              label: dayLabel(b.start, locale),
              value: b.count,
              tooltip: t("analytics.tooltip", { date, n: b.count, money: money(b.revenue, locale) }),
            };
          })}
        />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 font-semibold">{t("analytics.byStatus")}</h2>
          <BarList
            empty={t("analytics.empty")}
            rows={statuses.map((s) => ({ key: s.status, label: t(`status.${s.status}`), value: s.count, display: String(s.count) }))}
          />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 font-semibold">{t("analytics.byCity")}</h2>
          <BarList
            empty={t("analytics.empty")}
            rows={cities.map((c) => ({
              key: c.city,
              label: cityLabel(c.city),
              value: c.revenue,
              display: money(c.revenue, locale),
              tooltip: t("analytics.cityTooltip", { n: c.count, kg: Math.round(c.weightKg * 10) / 10 }),
            }))}
          />
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <h2 className="px-5 pt-5 pb-3 font-semibold">{t("analytics.topCustomers")}</h2>
          {top.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-slate-500">{t("analytics.empty")}</p>
          ) : (
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow className="[&>th]:px-5 [&>th]:text-xs [&>th]:text-muted-foreground">
                  <TableHead>{t("requests.col.customer")}</TableHead>
                  <TableHead>{t("analytics.col.shipments")}</TableHead>
                  <TableHead>{t("analytics.col.revenue")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {top.map((c) => (
                  <TableRow key={c.id} className="[&>td]:px-5 [&>td]:py-3">
                    <TableCell>
                      {c.name ?? t("common.customer", { id: c.id })}
                      {c.phone && (
                        <span className="block text-xs text-muted-foreground" dir="ltr">
                          {c.phone}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>{c.count}</TableCell>
                    <TableCell dir="ltr" className="text-start">
                      {money(c.revenue, locale)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 flex items-center gap-2 font-semibold">
            <Package className="size-4 text-brand-600" aria-hidden />
            {t("analytics.accounts")}
          </h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {(
              [
                ["users.filter.customer", accounts.customers],
                ["users.stats.staff", accounts.staff],
                ["users.stats.drivers", accounts.drivers],
                ["users.stats.banned", accounts.banned],
              ] as const
            ).map(([label, n]) => (
              <div key={label} className="rounded-lg bg-slate-50 p-3">
                <dt className="text-slate-500">{t(label)}</dt>
                <dd className="mt-1 text-xl font-bold">{n}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
