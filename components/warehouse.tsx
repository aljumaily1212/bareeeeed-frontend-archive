"use client";

import Link from "next/link";
import { Warehouse as WarehouseIcon } from "lucide-react";
import { useT } from "@/lib/i18n";
import { WAREHOUSES, setWarehouse, useWarehouse, warehouseName } from "@/lib/warehouses";
import { Select } from "@/components/common";

/** Picks the warehouse the staff member works in. Saved in this browser. */
export function WarehouseSelect({ className = "" }: { className?: string }) {
  const { t, locale } = useT();
  const { id } = useWarehouse();
  return (
    <Select aria-label={t("warehouse.choose")} value={id} onChange={(e) => setWarehouse(e.target.value)} className={className}>
      <option value="all">{t("warehouse.all")}</option>
      {WAREHOUSES.map((w) => (
        <option key={w.id} value={w.id}>
          {warehouseName(w, locale)}
        </option>
      ))}
    </Select>
  );
}

/** "Showing Baghdad warehouse only" above a filtered list, with a link to change it. */
export function WarehouseNote() {
  const { t, locale } = useT();
  const { current } = useWarehouse();
  if (!current) return null;
  return (
    <p className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-500">
      <WarehouseIcon className="size-4 text-brand-600" aria-hidden />
      {t("warehouse.showing", { name: warehouseName(current, locale) })}
      <Link href="/warehouses" replace className="font-medium text-brand-600 hover:underline">
        {t("warehouse.change")}
      </Link>
    </p>
  );
}
