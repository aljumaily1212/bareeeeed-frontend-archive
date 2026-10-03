"use client";

import { motion } from "motion/react";
import { Box, Home, Package, Plane, Truck, type LucideIcon } from "lucide-react";
import type { ShipmentStatus } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { EASE, Reveal } from "./motion-helpers";

// Same forward-only flow as the dashboard (business rule 5), from the customer's point of view.
const STEPS: { status: ShipmentStatus; icon: LucideIcon }[] = [
  { status: "packing", icon: Box },
  { status: "shipped", icon: Plane },
  { status: "arrived_in_iraq", icon: Package },
  { status: "out_for_delivery", icon: Truck },
  { status: "delivered", icon: Home },
];

const STEP_DELAY = 0.35;

export function Journey() {
  const { t } = useT();
  return (
    <section className="relative overflow-hidden bg-slate-900 py-20 text-white md:py-28">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(99,102,241,0.35),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(217,70,239,0.2),transparent_40%)]"
        aria-hidden
      />
      <div className="relative mx-auto max-w-6xl px-4 md:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">{t("landing.journey.title")}</h2>
          <p className="mt-3 text-lg text-slate-300">{t("landing.journey.subtitle")}</p>
        </Reveal>

        <div className="relative mt-16">
          {/* Track + progress bar that fills step by step */}
          <div className="absolute top-7 right-[10%] left-[10%] h-1 rounded-full bg-white/10" aria-hidden />
          <motion.div
            aria-hidden
            className="absolute top-7 right-[10%] left-[10%] h-1 origin-left rounded-full bg-gradient-to-r from-brand-500 to-fuchsia-500 rtl:origin-right rtl:bg-gradient-to-l"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: STEP_DELAY * (STEPS.length - 1), ease: "linear", delay: 0.2 }}
          />

          <ol className="relative grid grid-cols-5 gap-2">
            {STEPS.map((s, i) => (
              <motion.li
                key={s.status}
                className="flex flex-col items-center text-center"
                initial={{ opacity: 0.35 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ delay: 0.2 + i * STEP_DELAY, duration: 0.3 }}
              >
                <motion.span
                  className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-slate-800"
                  initial={{ scale: 0.8, backgroundColor: "#1e293b" }}
                  whileInView={{ scale: [0.8, 1.15, 1], backgroundColor: "#4f46e5" }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ delay: 0.2 + i * STEP_DELAY, duration: 0.5, ease: EASE }}
                >
                  <s.icon className="h-6 w-6" aria-hidden />
                </motion.span>
                <span className="mt-3 text-xs font-medium text-slate-200 sm:text-sm">{t(`status.${s.status}`)}</span>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
