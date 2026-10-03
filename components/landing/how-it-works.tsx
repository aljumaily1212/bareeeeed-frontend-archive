"use client";

import { motion } from "motion/react";
import { Home, Store, UserPlus, type LucideIcon } from "lucide-react";
import { useT, type MessageKey } from "@/lib/i18n";
import { EASE, Reveal } from "./motion-helpers";

const STEPS: { icon: LucideIcon; title: MessageKey; text: MessageKey }[] = [
  { icon: UserPlus, title: "landing.how.s1.title", text: "landing.how.s1.text" },
  { icon: Store, title: "landing.how.s2.title", text: "landing.how.s2.text" },
  { icon: Home, title: "landing.how.s3.title", text: "landing.how.s3.text" },
];

export function HowItWorks() {
  const { t } = useT();
  return (
    <section id="how" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">{t("landing.how.title")}</h2>
          <p className="mt-3 text-lg text-slate-600">{t("landing.how.subtitle")}</p>
        </Reveal>

        <div className="relative mt-14 grid gap-6 md:grid-cols-3">
          {/* Dashed line that draws itself between the steps (desktop) */}
          <motion.div
            aria-hidden
            className="absolute top-12 right-[16%] left-[16%] hidden h-px origin-left border-t-2 border-dashed border-brand-200 md:block rtl:origin-right"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 1.2, ease: EASE }}
          />

          {STEPS.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, delay: i * 0.18, ease: EASE }}
              whileHover={{ y: -6 }}
              className="relative rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm transition-shadow hover:shadow-xl hover:shadow-brand-900/5"
            >
              <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/30">
                <s.icon className="h-6 w-6" aria-hidden />
                <span className="absolute -top-2 -end-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-bold text-brand-700 ring-2 ring-brand-100">
                  {i + 1}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-slate-900">{t(s.title)}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{t(s.text)}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
