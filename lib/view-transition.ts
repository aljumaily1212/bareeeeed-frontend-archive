import { flushSync } from "react-dom";

// Page-change animations using the browser's View Transitions API.
// Browsers without it (or with "reduce motion" on) just switch instantly.

function canAnimate() {
  return (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Cross-fades the whole page while `update` runs (used for the language switch). */
export function fadeSwitch(update: () => void) {
  if (!canAnimate()) return update();
  document.documentElement.dataset.vt = "fade";
  const t = document.startViewTransition(() => flushSync(update));
  t.finished.finally(() => delete document.documentElement.dataset.vt);
}

/** The new page grows as a circle from (x, y) — used for the light/dark switch. */
export function circleSwitch(update: () => void, x: number, y: number) {
  if (!canAnimate()) return update();
  document.documentElement.dataset.vt = "circle";
  const t = document.startViewTransition(() => flushSync(update));
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  t.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 550, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  });
  t.finished.finally(() => delete document.documentElement.dataset.vt);
}
