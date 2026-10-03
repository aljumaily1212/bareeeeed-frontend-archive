"use client";

import { motion } from "motion/react";
import { Camera, MapPinned, Receipt, Truck, type LucideIcon } from "lucide-react";
import { useT, type MessageKey } from "@/lib/i18n";
import { EASE, Reveal } from "./motion-helpers";

const FEATURES: { icon: LucideIcon; title: MessageKey; text: MessageKey; color: string }[] = [
  { icon: Camera, title: "landing.features.photo.title", text: "landing.features.photo.text", color: "bg-emerald-100 text-emerald-700" },
  { icon: Receipt, title: "landing.features.price.title", text: "landing.features.price.text", color: "bg-amber-100 text-amber-700" },
  { icon: Truck, title: "landing.features.home.title", text: "landing.features.home.text", color: "bg-sky-100 text-sky-700" },
  { icon: MapPinned, title: "landing.features.track.title", text: "landing.features.track.text", color: "bg-fuchsia-100 text-fuchsia-700" },
];

export function Features() {
  const { t } = useT();
  return (
    <section className="bg-white py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <Reveal className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">{t("landing.features.title")}</h2>
        </Reveal>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: EASE }}
              whileHover="hover"
              className="group rounded-3xl border border-slate-200 bg-slate-50/60 p-6 transition-colors hover:border-brand-200 hover:bg-white"
            >
              <motion.span
                variants={{ hover: { rotate: [0, -10, 10, 0], scale: 1.1 } }}
                transition={{ duration: 0.5 }}
                className={`flex h-12 w-12 items-center justify-center rounded-2xl ${f.color}`}
              >
                <f.icon className="h-6 w-6" aria-hidden />
              </motion.span>
              <h3 className="mt-5 font-semibold text-slate-900">{t(f.title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{t(f.text)}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
