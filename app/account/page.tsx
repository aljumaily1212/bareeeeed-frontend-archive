"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { api } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { PackageInfo } from "@/components/account";
import { CardsSkeleton } from "@/components/skeleton";
import { Arrow, ErrorState, StatusBadge } from "@/components/common";

/** Customer home: their US address (to use in US stores), the latest packages and the shipments on the way. */
export default function AccountHomePage() {
  const { t } = useT();
  const { state, reload } = useLoad(async () => {
    const [address, packages, shipments] = await Promise.all([api.myAddress(), api.myPackages(), api.myShipments()]);
    return { address, packages, shipments };
  });
  const [copied, setCopied] = useState(false);

  if (state.status === "loading") return <CardsSkeleton count={3} />;
  if (state.status === "error") return <ErrorState message={errorText(state.error, t)} onRetry={reload} />;

  const { address, packages, shipments } = state.data;
  const lines = [address.name, address.street, `${address.city}, ${address.state} ${address.zip_code}, ${address.country ?? "USA"}`];
  const onTheWay = shipments.filter((s) => s.status !== "delivered");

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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{t("account.welcome", { name: address.name })}</h1>
        <p className="mt-1 text-slate-600">{t("account.welcomeText")}</p>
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
        </div>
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
          <SectionTitle title={t("account.activeShipments")} href="/account/shipments" />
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
                    <StatusBadge status={s.status} />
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
    </div>
  );
}

function SectionTitle({ title, href }: { title: string; href: string }) {
  const { t } = useT();
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="font-semibold">{title}</h2>
      <Link href={href} replace className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
        {t("account.seeAll")} <Arrow />
      </Link>
    </div>
  );
}
