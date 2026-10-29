"use client";

import { Fragment } from "react";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";
import { ScrollText, ShieldAlert } from "lucide-react";
import { useIsCustomer } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { PROHIBITED_RULE, RULES } from "@/lib/rules";
import { EASE, Reveal, scrollToSection } from "./motion-helpers";
import { PublicHeader } from "./public-header";

/** Rules & Regulations: the same 12 clauses as the Flutter app, with a list of contents to jump to each one. */
export function RulesPage() {
  const { t, locale } = useT();
  const isCustomer = useIsCustomer();

  return (
    <MotionConfig reducedMotion="user">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4 py-12 md:px-8 md:py-16">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/30">
            <ScrollText className="size-6" aria-hidden />
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{t("rules.title")}</h1>
          <p className="mt-3 max-w-2xl text-lg text-slate-600">{t("rules.subtitle")}</p>
        </motion.div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[260px_1fr]">
          {/* Contents: a sticky list on big screens, a row of chips on phones. */}
          <nav aria-label={t("rules.contents")} className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <p className="mb-3 text-sm font-semibold text-slate-500">{t("rules.contents")}</p>
            <ol className="-mx-4 flex gap-2 overflow-x-auto scrollbar-thin px-4 pb-2 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
              {RULES.map((r, i) => (
                <li key={i} className="shrink-0">
                  <a
                    href={`#rule-${i + 1}`}
                    onClick={scrollToSection}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors lg:whitespace-normal ${
                      i + 1 === PROHIBITED_RULE
                        ? "bg-red-50 font-medium text-red-700 hover:bg-red-100"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:text-brand-700 lg:border-0 lg:bg-transparent lg:hover:bg-slate-100"
                    }`}
                  >
                    <span className="text-xs font-bold text-slate-400">{i + 1}</span>
                    {r.title[locale]}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="min-w-0 space-y-4">
            {RULES.map((r, i) => {
              const prohibited = i + 1 === PROHIBITED_RULE;
              return (
                <Reveal key={i} y={16}>
                  <section
                    id={`rule-${i + 1}`}
                    className={`scroll-mt-24 rounded-2xl border bg-white p-6 ${prohibited ? "border-red-200 ring-4 ring-red-50" : "border-slate-200"}`}
                  >
                    <h2 className="flex items-center gap-3 text-lg font-semibold text-slate-900">
                      <span
                        className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                          prohibited ? "bg-red-100 text-red-700" : "bg-brand-50 text-brand-700"
                        }`}
                      >
                        {prohibited ? <ShieldAlert className="size-4" aria-hidden /> : i + 1}
                      </span>
                      {r.title[locale]}
                    </h2>
                    <RuleBody text={r.body[locale]} />
                  </section>
                </Reveal>
              );
            })}

            <div className="flex flex-wrap gap-3 pt-6">
              <Link
                href={isCustomer ? "/account" : "/account/register"}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white shadow-lg shadow-brand-600/30 hover:bg-brand-700"
              >
                {t(isCustomer ? "tutorial.cta.account" : "tutorial.cta.register")}
              </Link>
              <Link href="/" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-800 hover:bg-slate-50">
                {t("tutorial.cta.home")}
              </Link>
            </div>
          </div>
        </div>
      </main>
    </MotionConfig>
  );
}

/** Paragraphs, with the "•" lines grouped into a list. */
function RuleBody({ text }: { text: string }) {
  const blocks: (string | string[])[] = [];
  for (const line of text.split("\n").map((l) => l.trim())) {
    if (!line) continue;
    if (line.startsWith("•")) {
      const last = blocks[blocks.length - 1];
      const item = line.replace(/^•\s*/, "");
      if (Array.isArray(last)) last.push(item);
      else blocks.push([item]);
    } else {
      blocks.push(line);
    }
  }
  return (
    <div className="mt-3 space-y-3 leading-relaxed text-slate-600">
      {blocks.map((b, i) => (
        <Fragment key={i}>
          {Array.isArray(b) ? (
            <ul className="list-disc space-y-1.5 ps-5 marker:text-brand-500">
              {b.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p>{b}</p>
          )}
        </Fragment>
      ))}
    </div>
  );
}
