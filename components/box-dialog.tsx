"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { PackageCheck } from "lucide-react";
import { api, type Shipment } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { boxSchema, type BoxForm } from "@/lib/validation";
import { Button, Field, Input } from "@/components/common";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/**
 * Packing → shipped: every package of the order goes in ONE box. Staff weigh and measure that box,
 * then the shipment is sent (box first, then the status, so it never leaves without a box).
 */
export function BoxDialog({ shipment: s, onClose, onShipped }: { shipment: Shipment; onClose: () => void; onShipped: (s: Shipment) => void }) {
  const { t } = useT();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BoxForm>({ resolver: zodResolver(boxSchema) });

  async function onSubmit(values: BoxForm) {
    try {
      await api.packShipment(s.id, { box_weight_kg: values.weight_kg, box_size: values.size });
      const updated = await api.updateShipmentStatus(s.id, "shipped");
      onShipped(updated);
      toast.success(t("toast.boxShipped", { id: s.id }));
      onClose();
    } catch (err) {
      toast.error(errorText(err, t));
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !isSubmitting && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackageCheck className="size-5 text-brand-600" aria-hidden />
            {t("box.title", { id: s.id })}
          </DialogTitle>
          <DialogDescription>{t("box.text", { n: s.package_ids.length })}</DialogDescription>
        </DialogHeader>
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          {t("requests.packages")} {s.package_ids.map((id) => `#${id}`).join(", ")} · {t("common.kg", { n: s.total_weight_kg })}
        </p>
        <form id="pack-box" onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label={t("box.weight")} error={errors.weight_kg?.message}>
            <Input type="number" step="0.01" min="0" inputMode="decimal" invalid={!!errors.weight_kg} {...register("weight_kg", { valueAsNumber: true })} />
          </Field>
          <Field label={t("receive.size")} error={errors.size?.message} hint={t("receive.sizeHint")}>
            <Input dir="ltr" placeholder="40x30x20 cm" invalid={!!errors.size} {...register("size")} />
          </Field>
        </form>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="pack-box" loading={isSubmitting}>
            {t("box.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
