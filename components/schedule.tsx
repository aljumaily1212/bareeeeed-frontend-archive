"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarClock, Moon, Sun } from "lucide-react";
import { api, type DeliveryShift, type MyShipment } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { SHIFTS, dayLabel, slotLabel } from "@/lib/schedule";
import { useLoad } from "@/lib/useLoad";
import { cn } from "@/lib/utils";
import { Button } from "@/components/common";

/**
 * Customer: choose when the shipment is delivered — a day, and before or after 4 PM.
 * Each shift shows how many places are left; a full one can't be picked.
 */
export function SchedulePicker({ shipment: s, onDone }: { shipment: MyShipment; onDone: (s: MyShipment) => void }) {
  const { t, locale } = useT();
  const current = slotLabel(s.delivery_date, s.delivery_shift, t, locale);
  const [open, setOpen] = useState(!current);

  return (
    <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50/60 p-4">
      <p className="flex items-center gap-2 font-medium text-brand-900">
        <CalendarClock className="size-4" aria-hidden />
        {current ? t("schedule.current", { slot: current }) : t("schedule.pick")}
      </p>
      {open ? (
        <SlotForm shipment={s} onDone={(updated) => (onDone(updated), setOpen(false))} />
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="mt-2 text-sm font-medium text-brand-700 hover:underline">
          {t("schedule.change")}
        </button>
      )}
    </div>
  );
}

function SlotForm({ shipment: s, onDone }: { shipment: MyShipment; onDone: (s: MyShipment) => void }) {
  const { t, locale } = useT();
  const { state } = useLoad(() => api.getDeliverySlots(), "slots");
  const [date, setDate] = useState(s.delivery_date ?? "");
  const [shift, setShift] = useState<DeliveryShift | "">(s.delivery_shift ?? "");
  const [saving, setSaving] = useState(false);

  if (state.status === "loading") return <p className="mt-3 text-sm text-slate-500">…</p>;
  if (state.status === "error") return <p className="mt-3 text-sm text-red-600">{errorText(state.error, t)}</p>;

  const days = state.data;
  const day = days.find((d) => d.date === date);
  const isMine = (d: string, sh: DeliveryShift) => s.delivery_date === d && s.delivery_shift === sh;

  async function save() {
    if (!date || !shift) return;
    setSaving(true);
    try {
      onDone(await api.scheduleDelivery(s.id, date, shift));
      toast.success(t("toast.scheduled", { id: s.id }));
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-3 space-y-3">
      <p className="text-sm text-slate-600">{t("schedule.pickHint")}</p>
      {/* Days */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {days.map((d) => {
          const full = SHIFTS.every((sh) => d[sh].booked >= d[sh].limit && !isMine(d.date, sh));
          return (
            <button
              key={d.date}
              type="button"
              disabled={full}
              onClick={() => (setDate(d.date), setShift(""))}
              className={cn(
                "shrink-0 rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                date === d.date ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-brand-300",
              )}
            >
              {dayLabel(d.date, locale)}
            </button>
          );
        })}
      </div>
      {/* Shifts of the chosen day, with the places left */}
      {day && (
        <div className="grid gap-2 sm:grid-cols-2">
          {SHIFTS.map((sh) => {
            const left = day[sh].limit - day[sh].booked;
            const full = left <= 0 && !isMine(day.date, sh);
            const Icon = sh === "morning" ? Sun : Moon;
            return (
              <button
                key={sh}
                type="button"
                disabled={full}
                onClick={() => setShift(sh)}
                className={cn(
                  "flex items-center gap-3 rounded-lg border p-3 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                  shift === sh ? "border-brand-600 bg-white ring-2 ring-brand-200" : "border-slate-200 bg-white hover:border-brand-300",
                )}
              >
                <Icon className="size-5 text-brand-600" aria-hidden />
                <span className="flex-1">
                  <span className="block text-sm font-medium">{t(`schedule.${sh}`)}</span>
                  <span className={cn("block text-xs", full ? "text-red-600" : "text-slate-500")}>
                    {full ? t("schedule.full") : t("schedule.left", { n: Math.max(left, 0) })}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
      <Button onClick={save} loading={saving} disabled={!date || !shift}>
        {t("schedule.confirm")}
      </Button>
    </div>
  );
}

/** Staff: how full each upcoming day is (before / after 4 PM). */
export function ScheduleCapacity() {
  const { t, locale } = useT();
  const { state } = useLoad(() => api.getDeliverySlots(), "slots");
  if (state.status !== "success") return null;
  return (
    <section className="mb-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <CalendarClock className="size-4" aria-hidden />
        {t("schedule.capacity")}
      </h2>
      <p className="mb-3 text-xs text-slate-500">{t("schedule.capacityHint")}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {state.data.map((d) => (
          <div key={d.date} className="min-w-36 shrink-0 rounded-lg border border-slate-200 bg-white p-3 text-xs">
            <p className="mb-2 font-semibold text-slate-800">{dayLabel(d.date, locale)}</p>
            {SHIFTS.map((sh) => {
              const pct = Math.round((d[sh].booked / d[sh].limit) * 100);
              return (
                <div key={sh} className="mb-1.5 last:mb-0">
                  <div className="flex justify-between text-slate-500">
                    <span>{t(`schedule.${sh}Short`)}</span>
                    <span dir="ltr" className={pct >= 100 ? "font-semibold text-red-600" : ""}>
                      {d[sh].booked}/{d[sh].limit}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={cn("h-full rounded-full", pct >= 100 ? "bg-red-500" : "bg-brand-500")} style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
