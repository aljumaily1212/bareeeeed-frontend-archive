"use client";

import Link from "next/link";
import { MotionConfig } from "motion/react";
import { useIsStaff } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { Logo } from "@/components/logo";
import { About } from "./about";
import { DownloadApp } from "./download-app";
import { Features } from "./features";
import { Hero } from "./hero";
import { HowItWorks } from "./how-it-works";
import { Journey } from "./journey";
import { Navbar } from "./navbar";
import { PriceCalculator } from "./price-calculator";
import { Warehouse } from "./warehouse";
import { WelcomePrompt } from "./welcome-prompt";

/** Public landing page (also the APK download page). Animations respect "reduce motion" settings. */
export function LandingPage() {
  const { t } = useT();
  const isStaff = useIsStaff();
  return (
    <MotionConfig reducedMotion="user">
      <Navbar />
      <WelcomePrompt />
      <main className="overflow-x-clip">
        <Hero />
        <HowItWorks />
        <Warehouse />
        <Journey />
        <PriceCalculator />
        <Features />
        <About />
        <DownloadApp />
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 md:px-8">
          <Logo size={28} className="text-base" />
          <Link href="/rules" className="font-medium text-slate-600 hover:text-brand-600 hover:underline">
            {t("rules.link")}
          </Link>
          <Link href={isStaff ? "/shipments/requests" : "/login"} className="font-medium text-brand-600 hover:underline">
            {isStaff ? t("landing.nav.dashboard") : t("landing.nav.staff")}
          </Link>
        </div>
      </footer>
    </MotionConfig>
  );
}
