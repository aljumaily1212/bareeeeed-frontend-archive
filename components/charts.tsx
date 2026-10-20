"use client";

import type { LucideIcon } from "lucide-react";

// Small chart pieces for the analytics page, in plain HTML + Tailwind (no chart library).
// Every chart here is ONE series, so it uses one color (the brand color). Text stays in the
// normal text colors; the bar beside it carries the color. Each bar has a hover tooltip.

/** A headline number with its label (and an optional small note under it). */
export function StatTile({ label, value, note, icon: Icon }: { label: string; value: string; note?: string; icon: LucideIcon }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-500">{label}</p>
        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      {/* Big amounts (e.g. IQD 3,967,000) wrap inside the card instead of spilling out. */}
      <p className="mt-2 break-words text-xl font-bold leading-tight tracking-tight sm:text-2xl" dir="ltr">
        {value}
      </p>
      {note && <p className="mt-0.5 text-xs text-slate-400">{note}</p>}
    </div>
  );
}

export interface Column {
  key: string | number;
  /** Short label under the column (only some are shown so they don't collide). */
  label: string;
  value: number;
  /** Text shown on hover, e.g. "18 Oct · 3 shipments · IQD 70,000". */
  tooltip: string;
}

/** Columns over time (e.g. shipments per day). Always drawn left → right (oldest → newest), also in Arabic. */
export function ColumnChart({ columns, title }: { columns: Column[]; title: string }) {
  const max = Math.max(1, ...columns.map((c) => c.value));
  // Show about 6 labels whatever the number of columns.
  const every = Math.max(1, Math.ceil(columns.length / 6));
  return (
    <figure aria-label={title}>
      <div dir="ltr" className="relative">
        {/* Recessive guide lines at the top and middle, with the scale on the left. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-slate-200" />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-slate-200" />
        <span className="absolute -top-2.5 left-0 bg-white px-1 text-[10px] text-slate-400">{max}</span>

        <div className="flex h-44 items-end gap-0.5 ps-6">
          {columns.map((c, i) => (
            <div key={c.key} className="group relative flex h-full flex-1 items-end">
              {/* Hit target is the whole column height, bigger than the bar itself. */}
              <div
                className="w-full rounded-t-[4px] bg-brand-600 transition-colors group-hover:bg-brand-700"
                style={{ height: c.value ? `${(c.value / max) * 100}%` : "2px", opacity: c.value ? 1 : 0.25 }}
              />
              <span
                role="tooltip"
                dir="auto"
                // Fixed dark colors (not slate-900, which turns light in dark mode). Near the edges the box
                // lines up with the column instead of centering, so it never goes outside the chart.
                className={`pointer-events-none absolute bottom-full z-10 mb-2 hidden whitespace-nowrap rounded-md bg-[#0f172a] px-2.5 py-1.5 text-xs font-medium text-[#f8fafc] shadow-lg ring-1 ring-[#334155] group-hover:block ${
                  i < columns.length / 4 ? "left-0" : i >= (columns.length * 3) / 4 ? "right-0" : "left-1/2 -translate-x-1/2"
                }`}
              >
                {c.tooltip}
              </span>
            </div>
          ))}
        </div>
        {/* Labels can be wider than one column, so each one is centered under its column and allowed to overflow. */}
        <div className="mt-1 flex h-4 gap-0.5 ps-6">
          {columns.map((c, i) => (
            <span key={c.key} className="relative flex-1">
              {(i % every === 0 || i === columns.length - 1) && (
                <span
                  dir="auto"
                  className={`absolute top-0 whitespace-nowrap text-[10px] text-slate-400 ${
                    i === 0 ? "left-0" : i === columns.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2"
                  }`}
                >
                  {c.label}
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
      {/* Same numbers as a table for screen readers. */}
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {columns.map((c) => (
            <tr key={c.key}>
              <td>{c.tooltip}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export interface BarRow {
  key: string;
  label: string;
  value: number;
  /** The value as text next to the bar (e.g. a formatted price). */
  display: string;
  tooltip?: string;
}

/** Horizontal bars with the label above and the value at the end (good for long Arabic names). */
export function BarList({ rows, empty }: { rows: BarRow[]; empty: string }) {
  if (rows.length === 0 || rows.every((r) => r.value === 0)) {
    return <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">{empty}</p>;
  }
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key} className="group" title={r.tooltip}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
            <span className="text-slate-700">{r.label}</span>
            <span className="font-medium text-slate-900" dir="ltr">
              {r.display}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-e-[4px] bg-brand-600 transition-all duration-500 group-hover:bg-brand-700"
              style={{ width: `${r.value ? Math.max((r.value / max) * 100, 2) : 0}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
