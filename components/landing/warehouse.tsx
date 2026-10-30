"use client";

import { motion } from "motion/react";
import { Camera, PackageCheck, Scale, type LucideIcon } from "lucide-react";
import { useT, type MessageKey } from "@/lib/i18n";
import { LogoMark } from "@/components/logo";
import { EASE, Reveal } from "./motion-helpers";

const CX = 320;
const CY = 290;
const C = 0.866;

const rel = (x: number, y: number, z: number): [number, number] => [(x - y) * C, (x + y) * 0.5 - z];
const P = (x: number, y: number, z: number): [number, number] => {
  const [sx, sy] = rel(x, y, z);
  return [CX + sx, CY + sy];
};
const pts = (list: [number, number][]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

function Block({
  x,
  y,
  z,
  a,
  b,
  h,
  top,
  left,
  right,
}: {
  x: number;
  y: number;
  z: number;
  a: number;
  b: number;
  h: number;
  top: string;
  left: string;
  right: string;
}) {
  const p = (dx: number, dy: number, dz: number) => P(x + dx, y + dy, z + dz);
  return (
    <g>
      <polygon points={pts([p(-a, -b, h), p(a, -b, h), p(a, b, h), p(-a, b, h)])} fill={top} />
      <polygon points={pts([p(-a, b, 0), p(a, b, 0), p(a, b, h), p(-a, b, h)])} fill={left} />
      <polygon points={pts([p(a, -b, 0), p(a, b, 0), p(a, b, h), p(a, -b, h)])} fill={right} />
    </g>
  );
}

const BA = 22;
const BH = 34;
const CARD = { top: "#ecc08a", left: "#d9a066", right: "#bf8047", inner: "#9c6534", flap: "#f0c994" };
const BELT_Z = 40;

function OpenBox() {
  const p = (x: number, y: number, z: number) => rel(x, y, z);
  const a = BA;
  const h = BH;
  return (
    <g>
      <polygon points={pts([p(-a, -a, h), p(a, -a, h), p(a, -a - 12, h + 9), p(-a, -a - 12, h + 9)])} fill={CARD.flap} />
      <polygon points={pts([p(-a, -a, h), p(-a, a, h), p(-a - 12, a, h + 9), p(-a - 12, -a, h + 9)])} fill={CARD.top} />
      <polygon points={pts([p(-a, -a, h), p(a, -a, h), p(a, a, h), p(-a, a, h)])} fill={CARD.inner} />
      <polygon points={pts([p(-a, a, 0), p(a, a, 0), p(a, a, h), p(-a, a, h)])} fill={CARD.left} />
      <polygon points={pts([p(a, -a, 0), p(a, a, 0), p(a, a, h), p(a, -a, h)])} fill={CARD.right} />
      <polygon points={pts([p(-a, a, h), p(a, a, h), p(a, a + 12, h + 9), p(-a, a + 12, h + 9)])} fill={CARD.flap} />
      <polygon points={pts([p(a, -a, h), p(a, a, h), p(a + 12, a, h + 9), p(a + 12, -a, h + 9)])} fill={CARD.top} />
    </g>
  );
}

function SealedBox() {
  const p = (x: number, y: number, z: number) => rel(x, y, z);
  const a = BA;
  const h = BH;
  const [lx, ly] = p(a, a - 8, h - 8);
  return (
    <g>
      <polygon points={pts([p(-a, -a, h), p(a, -a, h), p(a, a, h), p(-a, a, h)])} fill={CARD.top} />
      <polygon points={pts([p(-a, a, 0), p(a, a, 0), p(a, a, h), p(-a, a, h)])} fill={CARD.left} />
      <polygon points={pts([p(a, -a, 0), p(a, a, 0), p(a, a, h), p(a, -a, h)])} fill={CARD.right} />
      <polygon points={pts([p(-a, -3, h), p(a, -3, h), p(a, 3, h), p(-a, 3, h)])} fill="#f6dcb4" />
      <polygon points={pts([p(a, -3, h), p(a, 3, h), p(a, 3, h - 12), p(a, -3, h - 12)])} fill="#f6dcb4" />
      <g transform={`matrix(${C} -0.5 0 1 ${lx} ${ly})`}>
        <rect x="0" y="0" width="16" height="12" rx="1.5" fill="#ffffff" />
        <rect x="0" y="0" width="16" height="3.5" rx="1" fill="#4f46e5" />
        <rect x="3" y="6" width="10" height="1.5" fill="#94a3b8" />
        <rect x="3" y="9" width="7" height="1.5" fill="#94a3b8" />
      </g>
    </g>
  );
}

const TRAVEL = 6;
const BOXES = 2;
const STEP = TRAVEL / BOXES;

function MovingBox({ from, to, delay, children }: { from: [number, number]; to: [number, number]; delay: number; children: React.ReactNode }) {
  return (
    <motion.g
      initial={{ x: from[0], y: from[1], opacity: 0 }}
      animate={{ x: [from[0], to[0]], y: [from[1], to[1]], opacity: [0, 1, 1, 0] }}
      transition={{
        x: { duration: TRAVEL, ease: "linear", repeat: Infinity, delay },
        y: { duration: TRAVEL, ease: "linear", repeat: Infinity, delay },
        opacity: { duration: TRAVEL, ease: "linear", repeat: Infinity, delay, times: [0, 0.1, 0.88, 1] },
      }}
    >
      {children}
    </motion.g>
  );
}

function MachineScreen() {
  const cycle = { duration: STEP, repeat: Infinity, ease: "linear" as const };
  return (
    <g>
      <rect x="25" y="8" width="90" height="34" rx="4" fill="#0f172a" />
      <motion.text
        x="70"
        y="30"
        textAnchor="middle"
        fontSize="13"
        fontWeight="700"
        fill="#a5b4fc"
        fontFamily="ui-monospace, monospace"
        animate={{ opacity: [1, 1, 0, 0, 0] }}
        transition={{ ...cycle, times: [0, 0.32, 0.36, 0.96, 1] }}
      >
        2.4 kg
      </motion.text>
      <motion.g animate={{ opacity: [0, 0, 1, 1, 0, 0] }} transition={{ ...cycle, times: [0, 0.34, 0.38, 0.55, 0.58, 1] }}>
        <rect x="60" y="17" width="20" height="14" rx="2" fill="#e2e8f0" />
        <rect x="64" y="14" width="7" height="4" rx="1" fill="#e2e8f0" />
        <circle cx="70" cy="24" r="4" fill="#0f172a" />
      </motion.g>
      <motion.rect
        x="25"
        y="8"
        width="90"
        height="34"
        rx="4"
        fill="#ffffff"
        animate={{ opacity: [0, 0, 0.85, 0, 0] }}
        transition={{ ...cycle, times: [0, 0.4, 0.43, 0.5, 1] }}
      />
      <motion.path
        d="M58 25 l8 8 l16 -16"
        fill="none"
        stroke="#86efac"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ opacity: [0, 0, 1, 1, 0] }}
        transition={{ ...cycle, times: [0, 0.58, 0.62, 0.96, 1] }}
      />
    </g>
  );
}

function WarehouseMachine() {
  const M = 70;
  const MH = 150;
  const leftFace = P(-M, M, 140);
  const rightFace = P(M, M, 140);

  const leftStart = P(0, 262, BELT_Z);
  const leftEnd = P(0, 94, BELT_Z);
  const rightStart = P(94, 0, BELT_Z);
  const rightEnd = P(258, 0, BELT_Z);

  return (
    <svg viewBox="0 0 640 500" className="h-auto w-full" role="img" aria-label="Warehouse machine">
      <ellipse cx={CX} cy={P(80, 80, 0)[1]} rx="290" ry="125" fill="#6366f1" opacity="0.07" />

      <Block x={0} y={0} z={0} a={M} b={M} h={MH} top="#e2e8f0" left="#cbd5e1" right="#94a3b8" />
      <g transform={`matrix(${C} 0.5 0 1 ${leftFace[0]} ${leftFace[1]})`}>
        <rect x="25" y="45" width="90" height="65" fill="#1e293b" />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={40 + i * 13} y="12" width="6" height="22" rx="2" fill="#94a3b8" />
        ))}
      </g>
      <g transform={`matrix(${C} -0.5 0 1 ${rightFace[0]} ${rightFace[1]})`}>
        <rect x="25" y="45" width="90" height="65" fill="#0f172a" />
        <MachineScreen />
      </g>

      {[
        { x: 0, y: 166, a: 40, b: 96 },
        { x: 166, y: 0, a: 96, b: 40 },
      ].map((belt, i) => (
        <g key={i}>
          {[
            [belt.x - belt.a + 6, belt.y + belt.b - 6],
            [belt.x + belt.a - 6, belt.y + belt.b - 6],
            [belt.x + belt.a - 6, belt.y - belt.b + 6],
          ].map(([lx, ly], j) => {
            const [x1, y1] = P(lx, ly, 30);
            const [x2, y2] = P(lx, ly, 0);
            return <line key={j} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />;
          })}
          <Block x={belt.x} y={belt.y} z={30} a={belt.a} b={belt.b} h={10} top="#334155" left="#475569" right="#1e293b" />
        </g>
      ))}
      <motion.line
        x1={leftStart[0]} y1={leftStart[1]} x2={leftEnd[0]} y2={leftEnd[1]}
        stroke="#64748b" strokeWidth="2" strokeDasharray="8 14"
        animate={{ strokeDashoffset: [0, -22] }}
        transition={{ duration: 22 / ((262 - 94) / TRAVEL), ease: "linear", repeat: Infinity }}
      />
      <motion.line
        x1={rightStart[0]} y1={rightStart[1]} x2={rightEnd[0]} y2={rightEnd[1]}
        stroke="#64748b" strokeWidth="2" strokeDasharray="8 14"
        animate={{ strokeDashoffset: [0, -22] }}
        transition={{ duration: 22 / ((258 - 94) / TRAVEL), ease: "linear", repeat: Infinity }}
      />

      {Array.from({ length: BOXES }, (_, i) => (
        <MovingBox key={`in-${i}`} from={leftStart} to={leftEnd} delay={i * STEP}>
          <OpenBox />
        </MovingBox>
      ))}
      {Array.from({ length: BOXES }, (_, i) => (
        <MovingBox key={`out-${i}`} from={rightStart} to={rightEnd} delay={i * STEP + STEP / 2}>
          <SealedBox />
        </MovingBox>
      ))}

      <motion.ellipse
        cx={CX}
        cy={P(0, 0, MH)[1]}
        rx="34"
        ry="14"
        fill="#0f172a"
        animate={{ opacity: [0.18, 0.1, 0.18], rx: [34, 28, 34] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.g animate={{ y: [0, -10, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}>
        <g transform={`translate(${CX - 36} ${P(0, 0, MH)[1] - 100})`}>
          <LogoMark size={72} />
        </g>
      </motion.g>
    </svg>
  );
}

const STEPS: { icon: LucideIcon; title: MessageKey; text: MessageKey }[] = [
  { icon: Scale, title: "landing.warehouse.weigh.title", text: "landing.warehouse.weigh.text" },
  { icon: Camera, title: "landing.warehouse.photo.title", text: "landing.warehouse.photo.text" },
  { icon: PackageCheck, title: "landing.warehouse.pack.title", text: "landing.warehouse.pack.text" },
];

export function Warehouse() {
  const { t } = useT();
  return (
    <section className="overflow-hidden py-20 md:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 md:px-8 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">{t("landing.warehouse.title")}</h2>
            <p className="mt-3 text-lg text-slate-600">{t("landing.warehouse.subtitle")}</p>
          </Reveal>
          <ul className="mt-8 space-y-5">
            {STEPS.map((s, i) => (
              <motion.li
                key={s.title}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.6, delay: i * 0.12, ease: EASE }}
                className="flex gap-4"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <s.icon className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="font-semibold text-slate-900">{t(s.title)}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{t(s.text)}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
        <Reveal delay={0.1}>
          <div dir="ltr" className="mx-auto max-w-xl">
            <WarehouseMachine />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
