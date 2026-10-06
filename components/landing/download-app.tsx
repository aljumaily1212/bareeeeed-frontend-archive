"use client";

import { motion } from "motion/react";
import { Camera, Download, Package, Smartphone } from "lucide-react";
import { APK_URL } from "@/lib/config";
import { useT } from "@/lib/i18n";
import { EASE, Reveal } from "./motion-helpers";

export function DownloadApp() {
  const { t } = useT();
  return (
    <section id="app" className="scroll-mt-20 px-4 py-20 md:px-8 md:py-28">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#4338ca] via-[#4f46e5] to-violet-600 px-6 py-14 text-white md:px-14 md:py-16">
        <div className="pointer-events-none absolute -top-20 -end-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" aria-hidden />

        <div className="relative grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">{t("landing.app.title")}</h2>
            <p className="mt-4 max-w-lg text-lg text-white/80">{t("landing.app.text")}</p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {APK_URL ? (
                <motion.a
                  href={APK_URL}
                  download
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center gap-3 rounded-2xl bg-white px-6 py-3.5 font-semibold text-brand-700 shadow-xl"
                >
                  <Download className="h-5 w-5" aria-hidden />
                  {t("landing.app.download")}
                </motion.a>
              ) : (
                <span className="inline-flex cursor-not-allowed items-center gap-3 rounded-2xl bg-white/20 px-6 py-3.5 font-semibold text-white/90">
                  <Download className="h-5 w-5" aria-hidden />
                  {t("landing.app.download")} · {t("landing.app.soon")}
                </span>
              )}
              <span className="flex items-center gap-2 text-sm text-white/80">
                <Smartphone className="h-4 w-4" aria-hidden />
                {t("landing.app.apk")}
              </span>
            </div>
          </Reveal>

          <PhoneMockup />
        </div>
      </div>
    </section>
  );
}

/** A simple drawn phone showing the customer's packages, floating gently. */
function PhoneMockup() {
  const { t } = useT();
  return (
    <motion.div
      initial={{ opacity: 0, y: 60, rotate: 6 }}
      whileInView={{ opacity: 1, y: 0, rotate: 3 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.9, ease: EASE }}
      className="mx-auto"
      aria-hidden
    >
      <motion.div
        animate={{ y: [0, -12, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="w-60 rounded-[2.2rem] border-[6px] border-slate-900 bg-slate-50 p-3 text-slate-900 shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-slate-300" />
        <div className="rounded-2xl bg-brand-600 p-3 text-white">
          <p className="text-[10px] opacity-80">{t("landing.hero.addressLabel")}</p>
          <p className="mt-1 font-mono text-sm font-semibold" dir="ltr">
            BR-10001
          </p>
        </div>
        <div className="mt-3 space-y-2">
          {[2.4, 0.8, 1.6].map((w, i) => (
            <motion.div
              key={w}
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.6 + i * 0.15, duration: 0.5, ease: EASE }}
              className="flex items-center gap-2 rounded-xl bg-white p-2 shadow-sm"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                {i === 0 ? <Camera className="h-4 w-4" /> : <Package className="h-4 w-4" />}
              </span>
              <div className="flex-1">
                <div className="h-2 w-16 rounded bg-slate-200" />
                <p className="mt-1 text-[10px] text-slate-500">{t("common.kg", { n: w })}</p>
              </div>
            </motion.div>
          ))}
        </div>
        <div className="mt-3 rounded-xl bg-slate-900 py-2 text-center text-[11px] font-semibold text-slate-50">
          {t("landing.hero.ctaPrice")}
        </div>
      </motion.div>
    </motion.div>
  );
}
