"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, Home, LogIn } from "lucide-react";
import { useT } from "@/lib/i18n";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo, LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { EASE } from "@/components/landing/motion-helpers";

/**
 * Full-page message for 404 (not found) and 401 (login needed), in the site's style:
 * the code with the logo box in place of the 0 — "4📦4" / "4📦1".
 */
export function StatusPage({ code }: { code: 404 | 401 }) {
  const { t } = useT();
  const router = useRouter();
  const is404 = code === 404;
  const [first, last] = String(code).split("").filter((_, i) => i !== 1);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 md:px-8">
        <Link href="/" className="text-xl">
          <Logo size={36} />
        </Link>
        <div className="flex gap-2">
          <ThemeToggle />
          <LanguageSwitch />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="tape-stripes w-full max-w-xl rounded-[2rem] bg-brand-600 p-6 sm:p-10">
          <div className="rounded-3xl bg-white p-8 text-center shadow-xl shadow-brand-900/20 sm:p-10">
            {/* 4 📦 4 — the box gently bounces like a lost parcel */}
            <div dir="ltr" className="flex items-center justify-center gap-3 text-7xl font-extrabold text-slate-900 sm:text-8xl">
              <span>{first}</span>
              <motion.span
                initial={{ y: -40, opacity: 0, rotate: -20 }}
                animate={{ y: [0, -10, 0], opacity: 1, rotate: [0, -6, 0] }}
                transition={{
                  opacity: { duration: 0.4 },
                  y: { duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: 0.4 },
                  rotate: { duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: 0.4 },
                }}
                className="inline-flex"
              >
                <LogoMark size={88} className="rounded-[1.4rem] shadow-lg shadow-brand-600/30" />
              </motion.span>
              <span>{last}</span>
            </div>

            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2, ease: EASE }}>
              <h1 className="mt-6 text-2xl font-bold text-slate-900 sm:text-3xl">
                {is404 ? t("notFound.title") : t("unauth.title")}
              </h1>
              <p className="mx-auto mt-3 max-w-sm text-slate-600">{is404 ? t("notFound.text") : t("unauth.text")}</p>

              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {is404 ? (
                  <>
                    <PrimaryLink href="/" icon={<Home className="h-4 w-4" aria-hidden />}>
                      {t("common.backHome")}
                    </PrimaryLink>
                    <button
                      type="button"
                      onClick={() => router.back()}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
                      {t("common.goBack")}
                    </button>
                  </>
                ) : (
                  <>
                    <PrimaryLink href="/login" icon={<LogIn className="h-4 w-4 rtl:rotate-180" aria-hidden />}>
                      {t("login.submit")}
                    </PrimaryLink>
                    <Link
                      href="/"
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Home className="h-4 w-4" aria-hidden />
                      {t("common.backHome")}
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}

function PrimaryLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="inline-flex">
      <Link
        href={href}
        className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 font-semibold text-white shadow-lg shadow-brand-600/30 hover:bg-brand-700"
      >
        {icon}
        {children}
      </Link>
    </motion.span>
  );
}
