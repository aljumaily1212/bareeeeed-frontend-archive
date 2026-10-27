"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Sparkles } from "lucide-react";
import { useSession } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { EASE } from "./motion-helpers";

const SEEN_KEY = "bareeed.welcomeSeen";

/** First visit only: asks "new here?" and sends new customers to the guide. Not shown to logged-in users. */
export function WelcomePrompt() {
  const router = useRouter();
  const { t } = useT();
  const { session, ready } = useSession();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!ready || session) return;
    let seen = true;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      // storage blocked: don't nag
    }
    if (seen) return;
    // A short pause so the page appears first.
    const timer = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(timer);
  }, [ready, session]);

  function answer(isNew: boolean) {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(false);
    if (isNew) router.push("/tutorial");
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="welcome"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => answer(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-title"
            initial={{ y: 40, scale: 0.95, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="tape-stripes bg-brand-600 px-6 py-8 text-center">
              <motion.span
                initial={{ rotate: -20, scale: 0 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 220, damping: 12, delay: 0.2 }}
                className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-lg"
              >
                <Sparkles className="size-8" aria-hidden />
              </motion.span>
            </div>
            <div className="px-6 pt-6 pb-6 text-center">
              <h2 id="welcome-title" className="text-2xl font-bold text-slate-900">
                {t("welcome.title")}
              </h2>
              <p className="mt-2 text-slate-600">{t("welcome.text")}</p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  autoFocus
                  onClick={() => answer(true)}
                  className="rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white shadow-lg shadow-brand-600/30 hover:bg-brand-700"
                >
                  {t("welcome.yes")}
                </button>
                <button
                  type="button"
                  onClick={() => answer(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t("welcome.no")}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
