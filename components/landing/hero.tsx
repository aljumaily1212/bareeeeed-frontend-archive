"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Camera, Check, Copy, Download, Plane, Calculator } from "lucide-react";
import { useT } from "@/lib/i18n";
import { EASE } from "./motion-helpers";

// Example address shown in the hero (not a real customer).
const EXAMPLE_ADDRESS = ["Bareeeeed Warehouse", "4120 Commerce Blvd, Suite BR-10001", "Wilmington, DE 19801, USA"];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } },
};
const item = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

export function Hero() {
  const { t } = useT();

  return (
    <section className="relative overflow-hidden pt-28 pb-20 md:pt-36 md:pb-28">
      <Backdrop />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 md:px-8 lg:grid-cols-[1.1fr_1fr]">
        {/* Text */}
        <motion.div variants={container} initial="hidden" animate="show">
          <motion.span
            variants={item}
            className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3 py-1 text-xs font-semibold text-brand-700 backdrop-blur"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-600" />
            </span>
            {t("landing.hero.badge")}
          </motion.span>

          <motion.h1 variants={item} className="mt-6 text-4xl leading-tight font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            {t("landing.hero.title1")}
            <br />
            <span className="bg-gradient-to-r from-brand-600 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent rtl:bg-gradient-to-l">
              {t("landing.hero.title2")}
            </span>
          </motion.h1>

          <motion.p variants={item} className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
            {t("landing.hero.subtitle")}
          </motion.p>

          <motion.div variants={item} className="mt-8 flex flex-wrap gap-3">
            <motion.a
              href="#app"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white shadow-lg shadow-brand-600/30 hover:bg-brand-700"
            >
              <Download className="h-5 w-5" aria-hidden />
              {t("landing.hero.ctaApp")}
            </motion.a>
            <motion.a
              href="#calculator"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Calculator className="h-5 w-5" aria-hidden />
              {t("landing.hero.ctaPrice")}
            </motion.a>
          </motion.div>
        </motion.div>

        {/* Visual */}
        <HeroVisual />
      </div>
    </section>
  );
}

/** Soft moving color blobs + a faint grid behind the hero. */
function Backdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-0" aria-hidden>
      <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-slate-200)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-slate-200)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)] opacity-60" />
      <motion.div
        className="absolute -top-24 start-[10%] h-80 w-80 rounded-full bg-brand-300/40 blur-3xl"
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-40 end-[5%] h-96 w-96 rounded-full bg-fuchsia-300/30 blur-3xl"
        animate={{ x: [0, -50, 0], y: [0, -20, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

function HeroVisual() {
  const { t } = useT();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(EXAMPLE_ADDRESS.join(", "));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard not allowed — ignore
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, rotate: -2 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ duration: 0.9, delay: 0.3, ease: EASE }}
      className="relative mx-auto w-full max-w-md"
    >
      {/* Address card */}
      <div className="relative rounded-3xl border border-white/60 bg-white/80 p-6 shadow-2xl shadow-brand-900/10 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-500">{t("landing.hero.addressLabel")}</p>
          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
            {t("landing.hero.poBox")} · <span dir="ltr">BR-10001</span>
          </span>
        </div>
        <div dir="ltr" className="mt-4 space-y-1 text-left font-mono text-[15px] text-slate-800">
          {EXAMPLE_ADDRESS.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <motion.button
          type="button"
          onClick={copy}
          whileTap={{ scale: 0.95 }}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-slate-50 hover:bg-slate-700"
        >
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          {copied ? t("landing.hero.copied") : t("landing.hero.copy")}
        </motion.button>

        <Route />
      </div>

      {/* Floating chips */}
      <motion.div
        className="absolute -top-6 -end-4 flex items-center gap-2 rounded-2xl border border-slate-100 bg-white px-3 py-2 text-sm font-medium shadow-xl sm:-end-10"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: [0, -8, 0] }}
        transition={{ opacity: { delay: 1, duration: 0.5 }, y: { delay: 1, duration: 4, repeat: Infinity, ease: "easeInOut" } }}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
          <Camera className="h-4 w-4" aria-hidden />
        </span>
        {t("landing.hero.arrived")}
      </motion.div>

      <motion.div
        className="absolute -bottom-6 -start-4 flex items-center gap-2 rounded-2xl border border-slate-100 bg-white px-3 py-2 text-sm font-medium shadow-xl sm:-start-10"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: [0, 8, 0] }}
        transition={{ opacity: { delay: 1.3, duration: 0.5 }, y: { delay: 1.3, duration: 5, repeat: Infinity, ease: "easeInOut" } }}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
          <Plane className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
        </span>
        {t("landing.hero.onTheWay")}
      </motion.div>
    </motion.div>
  );
}

// The plane follows this path in pixels, so the box around it has a fixed size (280 × 80).
const FLIGHT_PATH = "M 20 58 Q 140 -6 260 58";

/** Dashed flight path from the US to Iraq with a plane flying along it. Always drawn left → right like a map. */
function Route() {
  return (
    <div dir="ltr" className="mt-6 flex justify-center rounded-2xl bg-gradient-to-r from-brand-50 to-fuchsia-50 py-2">
      <div className="relative h-20 w-[280px]">
      <svg viewBox="0 0 280 80" width="280" height="80" className="absolute inset-0" aria-hidden>
        <motion.path
          d={FLIGHT_PATH}
          fill="none"
          stroke="#6366f1"
          strokeWidth="2"
          strokeDasharray="6 6"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.6, delay: 0.8, ease: "easeInOut" }}
        />
      </svg>
      <motion.div
        className="absolute text-brand-600"
        style={{ top: 0, left: 0, offsetPath: `path('${FLIGHT_PATH}')`, offsetRotate: "auto" }}
        initial={{ offsetDistance: "0%" }}
        animate={{ offsetDistance: "100%" }}
        transition={{ duration: 4, delay: 1.2, repeat: Infinity, repeatDelay: 0.8, ease: "easeInOut" }}
        aria-hidden
      >
        <Plane className="h-5 w-5 rotate-45" />
      </motion.div>
      <span className="absolute bottom-0 left-0 text-xs font-bold text-slate-700">USA</span>
      <span className="absolute right-0 bottom-0 text-xs font-bold text-slate-700">Iraq</span>
      </div>
    </div>
  );
}
