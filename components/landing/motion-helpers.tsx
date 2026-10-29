"use client";

import { useEffect, type MouseEvent, type ReactNode } from "react";
import { motion, useSpring, useTransform } from "motion/react";
import type { Locale } from "@/lib/i18n";
import { money } from "@/components/common";

/** Smooth "ease out" curve used across the landing page. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/** Smooth-scroll to the section in the link's href (#id) without adding a browser history entry. */
export function scrollToSection(e: MouseEvent<HTMLAnchorElement>) {
  const id = e.currentTarget.getAttribute("href")?.slice(1);
  const el = id && document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  // The address shows the section (so the link can be shared), but it REPLACES the page in the history:
  // Back leaves the page instead of going through every section that was clicked.
  history.replaceState(history.state, "", `#${id}`);
}

/** Fades + slides its content in when it scrolls into view (once). */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** A price that counts smoothly to its new value whenever it changes. */
export function AnimatedMoney({ value, locale, className = "" }: { value: number; locale: Locale; className?: string }) {
  const spring = useSpring(0, { stiffness: 90, damping: 18 });
  const text = useTransform(spring, (v) => money(v, locale));
  useEffect(() => {
    spring.set(value);
  }, [spring, value]);
  return <motion.span className={className}>{text}</motion.span>;
}
