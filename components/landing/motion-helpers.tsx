"use client";

import { useEffect, type ReactNode } from "react";
import { motion, useSpring, useTransform } from "motion/react";
import type { Locale } from "@/lib/i18n";
import { money } from "@/components/common";

/** Smooth "ease out" curve used across the landing page. */
export const EASE = [0.22, 1, 0.36, 1] as const;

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
