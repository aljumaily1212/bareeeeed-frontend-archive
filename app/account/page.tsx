"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Check, Copy, House, Package, PackageCheck, ShoppingBag, Truck, UserPlus, Warehouse, type LucideIcon } from "lucide-react";
import { api } from "@/lib/api";
import { cityName } from "@/lib/display";
import { errorText, useT, type MessageKey } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { Avatar, PackageInfo } from "@/components/account";
import { CardsSkeleton } from "@/components/skeleton";
import { Arrow, ErrorState, LiveBadge, StatusBadge, money } from "@/components/common";

/**
 * Customer home: their US address (to use in US stores), quick links to My packages / My shipments,
 * counts, the latest packages, shipments on the way, prices per city, and how it works.
 */
export default function AccountHomePage() {
  const { t, locale } = useT();
  // Refreshes itself every 30 s so the counts and "on the way" stay live.
  const { state, reload, updatedAt } = useLoad(async () => {
    const [address, packages, shipments, rates] = await Promise.all([
      api.myAddress(),
      api.myPackages(),
      api.myShipments(),
      api.getPublicRates(),
    ]);
    return { address, packages, shipments, rates };
  }, "", { every: 30_000 });
  const [copied, setCopied] = useState(false);

  if (state.status === "loading") return <CardsSkeleton count={3} />;
  if (state.status === "error") return <ErrorState message={errorText(state.error, t)} onRetry={reload} />;

  const { address, packages, shipments, rates } = state.data;
  const lines = [address.name, address.street, `${address.city}, ${address.state} ${address.zip_code}, ${address.country ?? "USA"}`];
  const onTheWay = shipments.filter((s) => s.status !== "delivered");

  const stats: { label: MessageKey; value: number; icon: LucideIcon; href: string; color: string }[] = [
    { label: "account.stats.arrived", value: packages.filter((p) => p.status === "arrived").length, icon: Warehouse, href: "/account/packages", color: "bg-emerald-100 text-emerald-700" },
    { label: "account.stats.inShipment", value: packages.filter((p) => p.status === "in_shipment").length, icon: Package, href: "/account/packages", color: "bg-sky-100 text-sky-700" },
    { label: "account.stats.onTheWay", value: onTheWay.length, icon: Truck, href: "/account/shipments?show=active", color: "bg-brand-100 text-brand-700" },
    { label: "account.stats.delivered", value: shipments.length - onTheWay.length, icon: PackageCheck, href: "/account/shipments?show=delivered", color: "bg-amber-100 text-amber-700" },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(lines.join(", "));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard not allowed — ignore
    }
  }

  return (
    <div className="space-y-10">
      <div className="flex items-center gap-4">
        <Link href="/account/profile" replace aria-label={t("account.nav.profile")}>
          <Avatar name={address.name} photoUrl={address.photo_url} size={56} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{t("account.welcome", { name: address.name })}</h1>
          <p className="mt-1 text-slate-600">{t("account.welcomeText")}</p>
        </div>
      </div>

      {/* US address, in the same style as the landing page */}
      <div className="tape-stripes rounded-[1.5rem] bg-brand-600 p-4 sm:p-6">
        <div className="rounded-2xl bg-white p-5 shadow-xl shadow-brand-900/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-500">{t("landing.hero.addressLabel")}</p>
            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
              {t("landing.hero.poBox")} · <span dir="ltr">{address.po_box_number}</span>
            </span>
          </div>
          <div dir="ltr" className="mt-4 space-y-1 text-left font-mono text-[15px] text-slate-800">
            {lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <button
            type="button"
            onClick={copy}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-slate-50 hover:bg-slate-700"
          >
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? t("landing.hero.copied") : t("landing.hero.copy")}
          </button>
          <Link href="/tutorial#step-4" className="ms-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
            {t("account.howToUse")}
          </Link>
        </div>
      </div>

      {/* How to order: the step-by-step guide (from copying the address to getting the package). */}
      <Link
        href="/tutorial"
        className="group flex items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 transition-colors hover:border-amber-300"
      >
        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-amber-950">
          <BookOpen className="size-6" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold text-amber-800">{t("account.howToOrder")}</span>
          <span className="block text-sm text-amber-700">{t("account.howToOrderText")}</span>
        </span>
        <span className="text-xl text-amber-700 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
          <Arrow />
        </span>
      </Link>

      {/* Big buttons to the two main pages */}
      <div className="grid gap-4 sm:grid-cols-2">
        <GoCard href="/account/packages" icon={Package} title={t("account.nav.packages")} text={t("account.go.packages")} />
        <GoCard href="/account/shipments" icon={Truck} title={t("account.nav.shipments")} text={t("account.go.shipments")} />
      </div>

      {/* Counts */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href, color }) => (
          <Link key={label} href={href} replace className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-brand-300">
            <span className={`inline-flex size-9 items-center justify-center rounded-lg ${color}`}>
              <Icon className="size-5" aria-hidden />
            </span>
            <p className="mt-3 text-2xl font-bold">{value}</p>
            <p className="text-sm text-slate-500">{t(label)}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <SectionTitle title={t("account.recentPackages")} href="/account/packages" />
          {packages.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">{t("account.packages.emptyHint")}</p>
          ) : (
            <ul className="space-y-2">
              {packages.slice(0, 3).map((p) => (
                <li key={p.id} className="rounded-xl border border-slate-200 bg-white p-3">
                  <PackageInfo pkg={p} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <SectionTitle title={t("account.activeShipments")} href="/account/shipments?show=active" extra={<LiveBadge updatedAt={updatedAt} />} />
          {onTheWay.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">{t("account.shipments.emptyHint")}</p>
          ) : (
            <ul className="space-y-2">
              {onTheWay.slice(0, 3).map((s) => (
                <li key={s.id} className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">
                      #{s.id} · {s.city}
                    </span>
                    <StatusBadge status={s.status} warehouse={s.current_warehouse} city={s.city} />
                  </div>
                  {s.delivery_code && (
                    <p className="mt-2 text-brand-700">
                      {t("account.code.title")}: <strong dir="ltr" className="font-mono text-base tracking-widest">{s.delivery_code}</strong>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Prices per city, from GET /rates */}
      {rates.length > 0 && (
        <section>
          <h2 className="font-semibold">{t("account.rates.title")}</h2>
          <p className="mb-3 text-sm text-slate-500">{t("account.rates.subtitle")}</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {rates.map((r) => (
              <div key={r.city} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="font-semibold">{cityName(r, locale)}</p>
                <p className="mt-2 text-sm text-slate-500">{t("rates.pricePerKg")}</p>
                <p className="font-medium" dir="ltr">
                  {money(r.price_per_kg, locale)}
                </p>
                <p className="mt-1 text-sm text-slate-500">{t("rates.deliveryFee")}</p>
                <p className="font-medium" dir="ltr">
                  {money(r.delivery_fee, locale)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* How it works, the same 3 steps as the landing page and the app */}
      <section>
        <h2 className="mb-3 font-semibold">{t("landing.how.title")}</h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {(
            [
              [UserPlus, "landing.how.s1.title", "landing.how.s1.text"],
              [ShoppingBag, "landing.how.s2.title", "landing.how.s2.text"],
              [House, "landing.how.s3.title", "landing.how.s3.text"],
            ] as [LucideIcon, MessageKey, MessageKey][]
          ).map(([Icon, title, text], i) => (
            <li key={title} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="text-xs font-semibold text-slate-400">{i + 1}</span>
              </div>
              <p className="mt-3 font-medium">{t(title)}</p>
              <p className="mt-1 text-sm text-slate-500">{t(text)}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/** A big link card to one of the main pages. */
function GoCard({ href, icon: Icon, title, text }: { href: string; icon: LucideIcon; title: string; text: string }) {
  return (
    <Link
      href={href}
      replace
      className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-brand-400"
    >
      <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
        <Icon className="size-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold">{title}</span>
        <span className="block text-sm text-slate-500">{text}</span>
      </span>
      <span className="text-xl text-brand-600 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
        <Arrow />
      </span>
    </Link>
  );
}

function SectionTitle({ title, href, extra }: { title: string; href: string; extra?: React.ReactNode }) {
  const { t } = useT();
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="flex flex-wrap items-center gap-2 font-semibold">
        {title}
        {extra}
      </h2>
      <Link href={href} replace className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
        {t("account.seeAll")} <Arrow />
      </Link>
    </div>
  );
}
