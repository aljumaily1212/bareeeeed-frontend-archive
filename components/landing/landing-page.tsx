"use client";

import Link from "next/link";
import { MotionConfig } from "motion/react";
import { useT } from "@/lib/i18n";
import { DownloadApp } from "./download-app";
import { Features } from "./features";
import { Hero } from "./hero";
import { HowItWorks } from "./how-it-works";
import { Journey } from "./journey";
import { Navbar } from "./navbar";
import { PriceCalculator } from "./price-calculator";

/** Public landing page (also the APK download page). Animations respect "reduce motion" settings. */
export function LandingPage() {
  const { t } = useT();
  return (
    <MotionConfig reducedMotion="user">
      <Navbar />
      <main className="overflow-x-clip">
        <Hero />
        <HowItWorks />
        <Journey />
        <PriceCalculator />
        <Features />
        <DownloadApp />
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 md:px-8">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-xs text-white">B</span>
            {t("app.name")}
          </div>
          <p>{t("landing.footer.team")}</p>
          <Link href="/login" className="font-medium text-brand-600 hover:underline">
            {t("landing.nav.staff")}
          </Link>
        </div>
      </footer>
    </MotionConfig>
  );
}
