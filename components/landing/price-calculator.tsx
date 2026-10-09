"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { MapPin, Scale } from "lucide-react";
import { api, type CityRate } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { Skeleton } from "@/components/skeleton";
import { money } from "@/components/ui";
import { AnimatedMoney, Reveal } from "./motion-helpers";

export function PriceCalculator() {
  const { t } = useT();
  const { state } = useLoad(() => api.getPublicRates());

  return (
    <section id="calculator" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 md:px-8 lg:grid-cols-2">
        <Reveal>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">{t("landing.calc.title")}</h2>
          <p className="mt-3 text-lg text-slate-600">{t("landing.calc.subtitle")}</p>
          <p className="mt-6 inline-block rounded-xl bg-slate-100 px-4 py-3 font-mono text-sm text-slate-700" dir="ltr">
            price = weight × city rate + delivery fee
          </p>
        </Reveal>

        <Reveal delay={0.15}>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-brand-900/5 md:p-8">
            {state.status === "loading" && <CalculatorSkeleton />}
            {state.status === "error" && <p className="py-10 text-center text-slate-500">{t("landing.calc.loadError")}</p>}
            {state.status === "success" && state.data.length > 0 && <CalculatorForm rates={state.data} />}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function CalculatorForm({ rates }: { rates: CityRate[] }) {
  const { t, locale } = useT();
  const [city, setCity] = useState(rates[0].city);
  const [weight, setWeight] = useState(2);

  // Each city has its own price per kg and delivery fee.
  const selected = rates.find((c) => c.city === city) ?? rates[0];
  const rate = selected.price_per_kg;
  const shipping = weight * rate;
  const total = Math.round(shipping + selected.delivery_fee);

  return (
    <div>
      {/* Cities as buttons */}
      <p className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
        <MapPin className="h-4 w-4 text-brand-600" aria-hidden />
        {t("landing.calc.city")}
      </p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("landing.calc.city")}>
        {rates.map((c) => {
          const active = c.city === city;
          return (
            <button
              key={c.city}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setCity(c.city)}
              className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                active ? "text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="city-pill"
                  className="absolute inset-0 rounded-full bg-brand-600"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative">{c.city}</span>
            </button>
          );
        })}
      </div>

      {/* Weight slider */}
      <div className="mt-7">
        <div className="mb-2 flex items-center justify-between text-sm font-medium text-slate-700">
          <span className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-brand-600" aria-hidden />
            {t("landing.calc.weight")}
          </span>
          <input
            type="number"
            min={0.1}
            max={50}
            step={0.1}
            value={weight}
            onChange={(e) => setWeight(Math.min(50, Math.max(0, Number(e.target.value) || 0)))}
            className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-center text-sm outline-none focus:ring-2 focus:ring-brand-500"
            aria-label={t("landing.calc.weight")}
          />
        </div>
        <input
          type="range"
          min={0.5}
          max={30}
          step={0.5}
          value={weight}
          onChange={(e) => setWeight(Number(e.target.value))}
          className="w-full accent-brand-600"
          aria-label={t("landing.calc.weight")}
        />
      </div>

      {/* Result */}
      <div className="mt-7 rounded-2xl bg-brand-600 p-5 text-white">
        <div className="space-y-1.5 text-sm text-white/80">
          <div className="flex justify-between gap-3">
            <span>
              {t("landing.calc.shipping")}{" "}
              <span dir="ltr" className="opacity-75">
                ({weight} kg × {money(rate, locale)})
              </span>
            </span>
            <span dir="ltr">{money(shipping, locale)}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span>{t("landing.calc.delivery")}</span>
            <span dir="ltr">{money(selected.delivery_fee, locale)}</span>
          </div>
        </div>
        <div className="mt-4 flex items-end justify-between border-t border-white/20 pt-4">
          <span className="font-medium">{t("landing.calc.total")}</span>
          <AnimatedMoney value={total} locale={locale} className="text-3xl font-bold tabular-nums" />
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">{t("landing.calc.note")}</p>
    </div>
  );
}

function CalculatorSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true">
      <Skeleton className="h-4 w-24" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-9 w-20 rounded-full" />
        ))}
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-32 w-full rounded-2xl" />
    </div>
  );
}
