"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { BookOpen, LayoutDashboard, LogIn, UserRound } from "lucide-react";
import { useIsCustomer, useIsStaff } from "@/lib/auth";
import { useT, type MessageKey } from "@/lib/i18n";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { EASE, scrollToSection } from "./motion-helpers";

const LINKS: { href: string; label: MessageKey }[] = [
  { href: "#how", label: "landing.nav.how" },
  { href: "#calculator", label: "landing.nav.calculator" },
  { href: "#about", label: "landing.nav.about" },
  { href: "#app", label: "landing.nav.app" },
];

export function Navbar() {
  const { t } = useT();
  const isStaff = useIsStaff();
  const isCustomer = useIsCustomer();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  // White background + shadow once the page is scrolled a little.
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 12));

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: EASE }}
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        scrolled ? "border-b border-slate-200/70 bg-white/85 shadow-sm backdrop-blur-md" : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-8">
        <Link href="/" className="text-xl">
          <Logo size={36} />
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={scrollToSection}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              {t(l.label)}
            </a>
          ))}
          {/* The guide for new customers (its own page). */}
          <Link
            href="/tutorial"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50"
          >
            <BookOpen className="h-4 w-4" aria-hidden />
            {t("landing.nav.tutorial")}
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSwitch />
          {/* Customers: their account (same as the mobile app), or the customer login. */}
          <Link
            href={isCustomer ? "/account" : "/account/login"}
            // On phones only the icon shows, so the link keeps its name for screen readers.
            aria-label={isCustomer ? t("landing.nav.account") : t("landing.nav.customer")}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-brand-700"
          >
            <UserRound className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">{isCustomer ? t("landing.nav.account") : t("landing.nav.customer")}</span>
          </Link>
          {/* Logged-in staff go straight to the dashboard; everyone else sees "Staff login". */}
          <Link
            href={isStaff ? "/shipments/requests" : "/login"}
            aria-label={isStaff ? t("landing.nav.dashboard") : t("landing.nav.staff")}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-50 transition-colors hover:bg-slate-700"
          >
            {isStaff ? (
              <LayoutDashboard className="h-4 w-4" aria-hidden />
            ) : (
              <LogIn className="h-4 w-4 rtl:rotate-180" aria-hidden />
            )}
            <span className="hidden sm:inline">{isStaff ? t("landing.nav.dashboard") : t("landing.nav.staff")}</span>
          </Link>
        </div>
      </nav>
    </motion.header>
  );
}
