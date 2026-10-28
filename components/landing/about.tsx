"use client";

import { useEffect, useRef } from "react";
import { motion, useInView, useReducedMotion, useSpring, useTransform } from "motion/react";
import {
  Clock,
  Eye,
  Earth,
  HeartHandshake,
  Layers,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useT, type MessageKey } from "@/lib/i18n";
import { EASE, Reveal } from "./motion-helpers";

// ---------- Data (real numbers only: the team and the project) ----------

const STATS: { value: number; label: MessageKey; icon: LucideIcon }[] = [
  { value: 6, label: "landing.about.stat.team", icon: Users },
  { value: 4, label: "landing.about.stat.weeks", icon: Clock },
  { value: 2, label: "landing.about.stat.apps", icon: Layers },
  { value: 2, label: "landing.about.stat.languages", icon: Earth },
];

const VALUES: { icon: LucideIcon; title: MessageKey; text: MessageKey }[] = [
  { icon: Eye, title: "landing.about.value.honest.title", text: "landing.about.value.honest.text" },
  { icon: HeartHandshake, title: "landing.about.value.close.title", text: "landing.about.value.close.text" },
  { icon: ShieldCheck, title: "landing.about.value.careful.title", text: "landing.about.value.careful.text" },
];

// ---------- Section ----------

export function About() {
  const { t } = useT();
  return (
    <section id="about" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        {/* Story + globe */}
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <span className="inline-flex rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-semibold text-brand-700">
              {t("landing.about.badge")}
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">{t("landing.about.title")}</h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-600">{t("landing.about.text1")}</p>
            <p className="mt-3 leading-relaxed text-slate-600">{t("landing.about.text2")}</p>
          </Reveal>
          <Reveal delay={0.15}>
            <Globe />
          </Reveal>
        </div>

        {/* Numbers */}
        <div className="mt-16 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.5, delay: i * 0.08, ease: EASE }}
              className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5"
            >
              <s.icon className="size-5 text-brand-600" aria-hidden />
              <p className="mt-3 text-3xl font-bold text-slate-900">
                <CountUp to={s.value} />
              </p>
              <p className="mt-1 text-sm text-slate-500">{t(s.label)}</p>
            </motion.div>
          ))}
        </div>

        {/* Values */}
        <Reveal className="mt-20 text-center">
          <h3 className="text-2xl font-bold tracking-tight text-slate-900">{t("landing.about.valuesTitle")}</h3>
        </Reveal>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {VALUES.map((v, i) => (
            <motion.div
              key={v.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, delay: i * 0.12, ease: EASE }}
              whileHover="hover"
              className="rounded-3xl bg-white p-7 shadow-sm ring-1 ring-slate-900/5"
            >
              <motion.span
                variants={{ hover: { rotate: [0, -12, 12, 0], scale: 1.1 } }}
                transition={{ duration: 0.5 }}
                className="flex size-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25"
              >
                <v.icon className="size-6" aria-hidden />
              </motion.span>
              <h4 className="mt-5 text-lg font-semibold text-slate-900">{t(v.title)}</h4>
              <p className="mt-2 leading-relaxed text-slate-600">{t(v.text)}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** A number that counts up from 0 when it scrolls into view. */
function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.8 });
  const spring = useSpring(0, { stiffness: 60, damping: 16 });
  const text = useTransform(spring, (v) => Math.round(v).toString());
  useEffect(() => {
    if (inView) spring.set(to);
  }, [inView, spring, to]);
  return <motion.span ref={ref}>{text}</motion.span>;
}

// ---------- Globe (inline SVG) ----------

// The flight path from the US (left) to Iraq (right); the plane follows the same path.
const ARC = "M 92 150 Q 170 40 262 140";

/** A globe whose lines move as if it spins, with a route drawn from the US to Iraq. */
function Globe() {
  const reduceMotion = useReducedMotion();
  return (
    <div dir="ltr" className="relative mx-auto aspect-square w-full max-w-sm">
      <svg viewBox="0 0 360 360" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <clipPath id="globe-clip">
            <circle cx="180" cy="180" r="140" />
          </clipPath>
        </defs>
        {/* soft halo */}
        <motion.circle
          cx="180"
          cy="180"
          r="162"
          className="fill-brand-100"
          animate={{ opacity: [0.35, 0.6, 0.35] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />
        <circle cx="180" cy="180" r="140" className="fill-brand-50 stroke-brand-200" strokeWidth="2" />
        <g clipPath="url(#globe-clip)" className="stroke-brand-200" fill="none" strokeWidth="1.5">
          {/* latitude lines */}
          {[-90, -45, 0, 45, 90].map((dy) => (
            <ellipse key={dy} cx="180" cy={180 + dy} rx={Math.sqrt(140 * 140 - dy * dy)} ry={10} />
          ))}
          {/* longitude lines: their width changes over time → looks like spinning */}
          {[0, 1, 2, 3].map((i) => (
            <motion.ellipse
              key={i}
              cx="180"
              cy="180"
              ry="140"
              initial={{ rx: 140 }}
              animate={{ rx: [140, 0, 140] }}
              transition={{ duration: 12, repeat: Infinity, ease: "linear", delay: -i * 3 }}
            />
          ))}
        </g>

        {/* the route draws itself, then the plane flies it */}
        <motion.path
          id="about-arc"
          d={ARC}
          fill="none"
          stroke="#4f46e5"
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.6, ease: "easeInOut" }}
        />
        {[
          [92, 150],
          [262, 140],
        ].map(([cx, cy], i) => (
          <g key={i}>
            <motion.circle
              cx={cx}
              cy={cy}
              r="7"
              fill="#4f46e5"
              initial={{ scale: 1, opacity: 0.5 }}
              animate={{ scale: [1, 3, 1], opacity: [0.5, 0, 0.5] }}
              transition={{ duration: 2.4, repeat: Infinity, delay: i * 1.2 }}
              style={{ transformOrigin: `${cx}px ${cy}px` }}
            />
            <circle cx={cx} cy={cy} r="7" fill="#4f46e5" stroke="#ffffff" strokeWidth="3" />
          </g>
        ))}
        <text x="92" y="182" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-slate-700">
          USA
        </text>
        <text x="262" y="172" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-slate-700">
          Iraq
        </text>
        {/* plane flying along the same path (SVG animateMotion: scales with the drawing, turns with the route) */}
        {!reduceMotion && (
          <g opacity="0">
            <circle r="13" fill="#ffffff" stroke="#c7d2fe" strokeWidth="1.5" />
            <path d="M8 0 L-6 -6 L-3 0 L-6 6 Z" fill="#4f46e5" />
            <animateMotion dur="3.5s" repeatCount="indefinite" rotate="auto" begin="1.6s">
              <mpath href="#about-arc" />
            </animateMotion>
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.88;1" dur="3.5s" begin="1.6s" repeatCount="indefinite" />
          </g>
        )}
      </svg>
    </div>
  );
}
