"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Lightbulb,
  MapPin,
  PackageCheck,
  Scale,
  Smartphone,
  Truck,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useIsCustomer } from "@/lib/auth";
import { useT, type MessageKey } from "@/lib/i18n";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { EASE, Reveal } from "./motion-helpers";

// Example customer used in the pictures (not a real account). Same address format as the hero.
const BOX = "BRD-100001";
const ADDRESS = ["Your Name", `4120 Commerce Blvd, Suite ${BOX}`, "Wilmington, DE 19801, USA"];

/** Famous US stores. Any store that delivers to a US address works the same way. */
const STORES: { name: string; url: string; color: string; text: string; about: { ar: string; en: string } }[] = [
  { name: "Amazon", url: "https://www.amazon.com", color: "#FF9900", text: "#111", about: { ar: "تقريباً كلشي", en: "Almost everything" } },
  { name: "eBay", url: "https://www.ebay.com", color: "#E53238", text: "#fff", about: { ar: "جديد ومستعمل ومزادات", en: "New, used and auctions" } },
  { name: "Walmart", url: "https://www.walmart.com", color: "#0071CE", text: "#fff", about: { ar: "بيت وأكل وإلكترونيات", en: "Home, food and electronics" } },
  { name: "Target", url: "https://www.target.com", color: "#CC0000", text: "#fff", about: { ar: "ملابس وبيت وألعاب", en: "Clothes, home and toys" } },
  { name: "Best Buy", url: "https://www.bestbuy.com", color: "#0046BE", text: "#FFE000", about: { ar: "إلكترونيات وموبايلات", en: "Electronics and phones" } },
  { name: "Nike", url: "https://www.nike.com", color: "#111111", text: "#fff", about: { ar: "أحذية وملابس رياضة", en: "Shoes and sportswear" } },
  { name: "Apple", url: "https://www.apple.com/shop", color: "#6B7280", text: "#fff", about: { ar: "أجهزة Apple", en: "Apple devices" } },
  { name: "iHerb", url: "https://www.iherb.com", color: "#458500", text: "#fff", about: { ar: "فيتامينات وعناية", en: "Vitamins and care" } },
  { name: "Sephora", url: "https://www.sephora.com", color: "#000000", text: "#fff", about: { ar: "مكياج وعطور", en: "Makeup and perfume" } },
  { name: "Etsy", url: "https://www.etsy.com", color: "#F1641E", text: "#fff", about: { ar: "هدايا وأشياء يدوية", en: "Gifts and handmade" } },
];

type Step = { icon: LucideIcon; title: MessageKey; text: MessageKey; art: ReactNode };

/** The customer guide: from creating an account to getting the package at home in Iraq. */
export function TutorialPage() {
  const { t } = useT();
  const isCustomer = useIsCustomer();

  const steps: Step[] = [
    { icon: UserPlus, title: "tutorial.s1.title", text: "tutorial.s1.text", art: <SignUpArt /> },
    { icon: BadgeCheck, title: "tutorial.s2.title", text: "tutorial.s2.text", art: <PoBoxArt /> },
    { icon: Copy, title: "tutorial.s3.title", text: "tutorial.s3.text", art: <CopyArt /> },
    { icon: MapPin, title: "tutorial.s4.title", text: "tutorial.s4.text", art: <CheckoutArt /> },
    { icon: Camera, title: "tutorial.s5.title", text: "tutorial.s5.text", art: <ArrivedArt /> },
    { icon: Truck, title: "tutorial.s6.title", text: "tutorial.s6.text", art: <RequestArt /> },
    { icon: PackageCheck, title: "tutorial.s7.title", text: "tutorial.s7.text", art: <CodeArt /> },
  ];

  return (
    <MotionConfig reducedMotion="user">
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
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
            >
              <UserPlus className="size-4" aria-hidden />
              <span className="hidden sm:inline">{t(isCustomer ? "tutorial.cta.account" : "tutorial.cta.register")}</span>
            </Link>
          </div>
        </nav>
      </header>

      <main className="overflow-x-clip">
        {/* Intro */}
        <section className="relative border-b border-slate-200 py-16 md:py-24">
          <div className="mx-auto max-w-4xl px-4 text-center md:px-8">
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-semibold text-brand-700"
            >
              <Lightbulb className="size-3.5" aria-hidden />
              {t("tutorial.badge")}
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
              className="mt-6 text-4xl leading-tight font-bold tracking-tight text-slate-900 sm:text-5xl"
            >
              {t("tutorial.title1")}
              <br />
              <span className="text-brand-600">{t("tutorial.title2")}</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
              className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-600"
            >
              {t("tutorial.subtitle")}
            </motion.p>

            {/* The 7 steps at a glance; each jumps to its step. */}
            <motion.ol
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.35 } } }}
              className="mt-10 flex flex-wrap justify-center gap-2"
            >
              {steps.map((s, i) => (
                <motion.li key={s.title} variants={{ hidden: { opacity: 0, scale: 0.8 }, show: { opacity: 1, scale: 1 } }}>
                  <a
                    href={`#step-${i + 1}`}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm transition-colors hover:border-brand-300 hover:text-brand-700"
                  >
                    <span className="inline-flex size-5 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    {t(s.title)}
                  </a>
                </motion.li>
              ))}
            </motion.ol>
          </div>
        </section>

        {/* Steps: a line runs down the middle, each step has its text and a small picture of the screen. */}
        <section className="relative mx-auto max-w-6xl px-4 py-16 md:px-8 md:py-24">
          <div className="absolute inset-y-24 start-[1.45rem] w-0.5 bg-gradient-to-b from-brand-200 via-brand-400 to-brand-200 md:start-1/2 md:-translate-x-1/2 rtl:md:translate-x-1/2" aria-hidden />
          <ol className="space-y-20 md:space-y-28">
            {steps.map((s, i) => (
              <li key={s.title} id={`step-${i + 1}`} className="relative scroll-mt-24">
                <div className="grid items-center gap-8 ps-16 md:grid-cols-2 md:gap-20 md:ps-0">
                  <Reveal className={i % 2 ? "md:order-2" : ""}>
                    <StepText n={i + 1} icon={s.icon} title={t(s.title)} text={t(s.text)}>
                      {i === 0 && (
                        <Link
                          href={isCustomer ? "/account" : "/account/register"}
                          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700"
                        >
                          {t(isCustomer ? "tutorial.cta.account" : "tutorial.s1.cta")}
                          <ArrowLeft className="size-4 ltr:rotate-180" aria-hidden />
                        </Link>
                      )}
                      {i === 3 && (
                        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
                          {t("tutorial.s4.warn")}
                        </p>
                      )}
                    </StepText>
                  </Reveal>
                  <Reveal delay={0.15} className={i % 2 ? "md:order-1" : ""}>
                    {s.art}
                  </Reveal>
                </div>
                {/* The step number sits on the line. */}
                <motion.span
                  initial={{ scale: 0 }}
                  whileInView={{ scale: 1 }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ type: "spring", stiffness: 260, damping: 18 }}
                  className="absolute top-0 start-0 flex size-12 items-center justify-center rounded-full border-4 border-white bg-brand-600 text-lg font-bold md:size-[4.25rem] md:text-2xl text-white shadow-lg shadow-brand-600/30 md:start-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 rtl:md:translate-x-1/2"
                  aria-hidden
                >
                  {i + 1}
                </motion.span>
              </li>
            ))}
          </ol>
        </section>

        <Stores />
        <Tips />

        {/* Ready? */}
        <section className="px-4 pb-24 md:px-8">
          <Reveal className="tape-stripes mx-auto max-w-4xl rounded-[2rem] bg-brand-600 p-4 sm:p-6">
            <div className="rounded-3xl bg-white px-6 py-12 text-center">
              <h2 className="text-3xl font-bold text-slate-900">{t("tutorial.cta.title")}</h2>
              <p className="mx-auto mt-3 max-w-xl text-slate-600">{t("tutorial.cta.text")}</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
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
          </Reveal>
        </section>
      </main>
    </MotionConfig>
  );
}

function StepText({ n, icon: Icon, title, text, children }: { n: number; icon: LucideIcon; title: string; text: string; children?: ReactNode }) {
  const { t } = useT();
  return (
    <div>
      <p className="flex items-center gap-2 text-sm font-semibold text-brand-600">
        <Icon className="size-4" aria-hidden />
        {t("tutorial.step", { n })}
      </p>
      <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h2>
      <p className="mt-3 text-lg leading-relaxed text-slate-600">{text}</p>
      {children}
    </div>
  );
}

/** A rounded "phone screen" frame for the pictures. */
function Screen({ children, tilt = 0 }: { children: ReactNode; tilt?: number }) {
  return (
    <motion.div
      whileHover={{ rotate: 0, y: -4 }}
      style={{ rotate: tilt }}
      className="mx-auto w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/10"
    >
      {children}
    </motion.div>
  );
}

function FakeField({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <p className="mb-1 text-[11px] font-medium text-slate-500">{label}</p>
      <p
        dir="ltr"
        className={`rounded-lg border px-3 py-2 text-left font-mono text-[13px] ${
          highlight ? "border-amber-400 bg-amber-50 font-bold text-amber-900 ring-4 ring-amber-100 dark:text-amber-300 dark:ring-amber-400/20" : "border-slate-200 bg-slate-50 text-slate-800"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function SignUpArt() {
  const { t } = useT();
  return (
    <Screen tilt={-2}>
      <p className="text-center font-semibold">{t("account.register.title")}</p>
      <div className="mt-4 space-y-3">
        <FakeField label={t("users.form.name")} value="Your Name" />
        <FakeField label={t("login.phone")} value="07XX XXX XXXX" />
        <FakeField label={t("login.password")} value="••••••••" />
      </div>
      <div className="mt-4 rounded-lg bg-brand-600 py-2 text-center text-sm font-semibold text-white">{t("account.register.submit")}</div>
    </Screen>
  );
}

function PoBoxArt() {
  const { t } = useT();
  return (
    <Screen tilt={2}>
      <div className="flex flex-col items-center py-4 text-center">
        <motion.span
          initial={{ scale: 0, rotate: -30 }}
          whileInView={{ scale: 1, rotate: 0 }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.2 }}
          className="flex size-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700"
        >
          <Check className="size-8" aria-hidden />
        </motion.span>
        <p className="mt-4 font-semibold text-slate-900">{t("tutorial.s2.ready")}</p>
        <p className="mt-3 text-xs text-slate-500">{t("landing.hero.poBox")}</p>
        <p dir="ltr" className="mt-1 rounded-xl bg-brand-50 px-4 py-2 font-mono text-2xl font-bold tracking-wider text-brand-700">
          {BOX}
        </p>
      </div>
    </Screen>
  );
}

function CopyArt() {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  // A real copy of the example, so the customer can try the button.
  async function copy() {
    try {
      await navigator.clipboard.writeText(ADDRESS.join(", "));
    } catch {
      // clipboard not allowed — still show the feedback
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  return (
    <div className="tape-stripes mx-auto w-full max-w-sm rounded-[1.5rem] bg-brand-600 p-3">
      <div className="rounded-2xl bg-white p-5">
        <p className="text-sm font-medium text-slate-500">{t("landing.hero.addressLabel")}</p>
        <div dir="ltr" className="mt-3 space-y-1 text-left font-mono text-sm text-slate-800">
          {ADDRESS.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <motion.button
          type="button"
          onClick={copy}
          whileTap={{ scale: 0.94 }}
          animate={copied ? {} : { scale: [1, 1.06, 1] }}
          transition={copied ? {} : { duration: 1.6, repeat: Infinity }}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-slate-50"
        >
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? t("landing.hero.copied") : t("landing.hero.copy")}
        </motion.button>
      </div>
    </div>
  );
}

/** What a US store's shipping form looks like, filled with the customer's US address. */
function CheckoutArt() {
  const { t } = useT();
  return (
    <Screen>
      {/* US stores are in English, left to right. */}
      <div dir="ltr" className="flex items-center justify-between">
        <p className="font-semibold">Shipping address</p>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">Checkout</span>
      </div>
      <div dir="ltr" className="mt-4 space-y-2.5">
        <FakeField label="Full name" value="Your Name" />
        <FakeField label="Address line 1" value="4120 Commerce Blvd" />
        <FakeField label="Address line 2" value={`Suite ${BOX}`} highlight />
        <div className="grid grid-cols-3 gap-2">
          <FakeField label="City" value="Wilmington" />
          <FakeField label="State" value="DE" />
          <FakeField label="ZIP" value="19801" />
        </div>
        <FakeField label="Country" value="United States" />
      </div>
      <p className="mt-3 text-xs text-slate-500">{t("tutorial.s4.name")}</p>
    </Screen>
  );
}

function ArrivedArt() {
  const { t } = useT();
  return (
    <Screen tilt={-2}>
      <motion.div
        initial={{ y: -16, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ delay: 0.3, duration: 0.5, ease: EASE }}
        className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800"
      >
        <BadgeCheck className="size-4" aria-hidden />
        {t("tutorial.s5.arrived")}
      </motion.div>
      <div className="mt-4 flex items-center gap-3">
        <span className="flex size-16 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Camera className="size-7" aria-hidden />
        </span>
        <div className="text-sm">
          <p className="font-semibold">#1024</p>
          <p className="flex items-center gap-1 text-slate-500">
            <Scale className="size-3.5" aria-hidden />
            {t("common.kg", { n: 2.4 })} · <span dir="ltr">30x20x10 cm</span>
          </p>
        </div>
        <span className="ms-auto rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">{t("packageStatus.arrived")}</span>
      </div>
    </Screen>
  );
}

function RequestArt() {
  const { t } = useT();
  return (
    <Screen tilt={2}>
      <p className="font-semibold">{t("account.ship.title")}</p>
      <div className="mt-4 space-y-3">
        <FakeField label={t("account.ship.city")} value="Baghdad" />
        <FakeField label={t("account.ship.address")} value="Al-Mansour, St 14, House 7" />
      </div>
      <div className="mt-4 flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3">
        <span className="text-sm text-brand-700">{t("account.ship.price")}</span>
        <span dir="ltr" className="font-bold text-brand-800">
          IQD 91,400
        </span>
      </div>
    </Screen>
  );
}

function CodeArt() {
  const { t } = useT();
  return (
    <Screen tilt={-2}>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <motion.div
          initial={{ width: "10%" }}
          whileInView={{ width: "82%" }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: EASE }}
          className="h-full rounded-full bg-brand-600"
        />
      </div>
      <div className="mt-5 rounded-xl border border-brand-200 bg-brand-50 p-4 text-center">
        <p className="text-sm font-medium text-brand-700">{t("tutorial.s7.code")}</p>
        <p dir="ltr" className="my-1 font-mono text-4xl font-bold tracking-[0.3em] text-brand-800">
          4821
        </p>
        <p className="flex items-center justify-center gap-1 text-xs text-brand-700">
          <Smartphone className="size-3.5" aria-hidden />
          {t("tutorial.s7.hint")}
        </p>
      </div>
    </Screen>
  );
}

function Stores() {
  const { t, locale } = useT();
  return (
    <section className="border-y border-slate-200 bg-white py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-slate-900">{t("tutorial.stores.title")}</h2>
          <p className="mt-3 text-lg text-slate-600">{t("tutorial.stores.text")}</p>
        </Reveal>
        <ul className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {STORES.map((s, i) => (
            <motion.li
              key={s.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: i * 0.04, ease: EASE }}
            >
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:-translate-y-1 hover:border-brand-300 hover:shadow-lg"
                >
                  <span
                    className="flex h-12 items-center justify-center rounded-xl text-lg font-extrabold tracking-tight"
                    style={{ backgroundColor: s.color, color: s.text }}
                  >
                    {s.name}
                  </span>
                  <span className="mt-3 text-sm text-slate-600">{s.about[locale]}</span>
                  <span className="mt-auto flex items-center gap-1 pt-2 text-xs font-medium text-brand-600 group-hover:underline">
                    {t("tutorial.stores.visit")}
                    <ExternalLink className="size-3" aria-hidden />
                  </span>
                </a>
            </motion.li>
          ))}
        </ul>
        <p className="mt-8 text-center text-slate-500">{t("tutorial.stores.more")}</p>
      </div>
    </section>
  );
}

function Tips() {
  const { t } = useT();
  const tips: [LucideIcon, MessageKey, MessageKey][] = [
    [BadgeCheck, "tutorial.tips.box.title", "tutorial.tips.box.text"],
    [UserPlus, "tutorial.tips.name.title", "tutorial.tips.name.text"],
    [Smartphone, "tutorial.tips.track.title", "tutorial.tips.track.text"],
  ];
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 md:px-8 md:py-24">
      <Reveal>
        <h2 className="flex items-center justify-center gap-2 text-center text-3xl font-bold text-slate-900">
          <Lightbulb className="size-7 text-amber-500" aria-hidden />
          {t("tutorial.tips.title")}
        </h2>
      </Reveal>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {tips.map(([Icon, title, text], i) => (
          <Reveal key={title} delay={i * 0.1}>
            <div className="h-full rounded-2xl border border-slate-200 bg-white p-6">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="size-5" aria-hidden />
              </span>
              <p className="mt-4 font-semibold text-slate-900">{t(title)}</p>
              <p className="mt-1 text-slate-600">{t(text)}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
