"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api, type Package } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { MAX_PHOTO_MB, packageSchema, type PackageForm } from "@/lib/validation";
import { Button, Card, EmptyState, Field, Input, PageHeader } from "@/components/common";

export default function ReceivePackagePage() {
  const { t } = useT();
  const [fileKey, setFileKey] = useState(0); // changing it clears the file input
  const [preview, setPreview] = useState<string | null>(null);
  const [received, setReceived] = useState<Package[]>([]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PackageForm>({ resolver: zodResolver(packageSchema) });

  // Free the preview URL when the photo changes.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function onSubmit(values: PackageForm) {
    try {
      const pkg = await api.createPackage(values);
      setReceived((r) => [pkg, ...r]);
      toast.success(t("toast.packageCreated", { id: pkg.id, box: pkg.po_box_number }));
      // Reset the form for the next package
      reset();
      setPreview(null);
      setFileKey((k) => k + 1);
    } catch (err) {
      toast.error(errorText(err, t));
    }
  }

  return (
    <>
      <PageHeader title={t("receive.title")} description={t("receive.description")} />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <Field label={t("receive.poBox")} error={errors.po_box_number?.message} hint={t("receive.poBoxHint")}>
              <Input dir="ltr" placeholder="BR-10001" invalid={!!errors.po_box_number} {...register("po_box_number")} />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("receive.weight")} error={errors.weight_kg?.message}>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  invalid={!!errors.weight_kg}
                  {...register("weight_kg", { valueAsNumber: true })}
                />
              </Field>
              <Field label={t("receive.size")} error={errors.size?.message} hint={t("receive.sizeHint")}>
                <Input dir="ltr" placeholder="30x20x10 cm" invalid={!!errors.size} {...register("size")} />
              </Field>
            </div>

            <Controller
              control={control}
              name="photo"
              render={({ field, fieldState }) => (
                <Field label={t("receive.photo")} error={fieldState.error?.message} hint={t("receive.photoHint", { mb: MAX_PHOTO_MB })}>
                  <input
                    key={fileKey}
                    type="file"
                    accept="image/*"
                    onBlur={field.onBlur}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      field.onChange(file);
                      setPreview(file ? URL.createObjectURL(file) : null);
                    }}
                    className="block w-full text-sm text-slate-600 file:me-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-200"
                  />
                </Field>
              )}
            />
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="h-40 w-40 rounded-lg border border-slate-200 object-cover" />
            )}

            <Button type="submit" loading={isSubmitting}>
              {t("receive.submit")}
            </Button>
          </form>
        </Card>

        <div>
          <h2 className="mb-3 text-sm font-semibold text-slate-700">{t("receive.recent")}</h2>
          {received.length === 0 ? (
            <EmptyState title={t("receive.recentEmpty")} description={t("receive.recentEmptyHint")} />
          ) : (
            <ul className="space-y-3">
              {received.map((p) => (
                <li key={p.id} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={api.photoUrl(p.photo_url)} alt="" className="h-14 w-14 rounded-md object-cover" />
                  <div className="text-sm">
                    <p className="font-medium">
                      #{p.id} · <span dir="ltr">{p.po_box_number}</span>
                    </p>
                    <p className="text-slate-500">
                      {t("common.kg", { n: p.weight_kg })} · <span dir="ltr">{p.size}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
