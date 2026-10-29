"use client";

import Link from "next/link";
import { UserPlus } from "lucide-react";
import { useIsCustomer } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

/** Top bar of the public pages (guide, rules): logo, theme, language, and sign up (or "my account"). */
export function PublicHeader() {
  const { t } = useT();
  const isCustomer = useIsCustomer();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
        <Link href="/" className="text-xl">
          <Logo size={36} />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSwitch />
          <Link
            href={isCustomer ? "/account" : "/account/register"}
            aria-label={t(isCustomer ? "tutorial.cta.account" : "tutorial.cta.register")}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
          >
            <UserPlus className="size-4" aria-hidden />
            <span className="hidden sm:inline">{t(isCustomer ? "tutorial.cta.account" : "tutorial.cta.register")}</span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
