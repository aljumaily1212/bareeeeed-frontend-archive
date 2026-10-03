"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api, type Package, type PoBox } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { MAX_PHOTO_MB, packageSchema, type PackageForm } from "@/lib/validation";
import { Button, Card, EmptyState, Field, Input, PageHeader, Select } from "@/components/ui";

type Lookup = { status: "idle" } | { status: "loading" } | { status: "found"; box: PoBox } | { status: "error"; message: string };

export default function ReceivePackagePage() {
  const { t } = useT();
  const [fileKey, setFileKey] = useState(0); // changing it clears the file input
  const [lookup, setLookup] = useState<Lookup>({ status: "idle" });
  const [preview, setPreview] = useState<string | null>(null);
  const [received, setReceived] = useState<(Package & { customer: string; box: string })[]>([]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    getValues,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<PackageForm>({ resolver: zodResolver(packageSchema) });

  // Free the preview URL when the photo changes.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function lookUp() {
    const number = getValues("po_box_number")?.trim();
    if (!number) {
      setError("po_box_number", { message: "v.required" });
      return;
    }
    clearErrors("po_box_number");
    setLookup({ status: "loading" });
    try {
      setLookup({ status: "found", box: await api.lookupPoBox(number) });
    } catch (err) {
      setLookup({ status: "error", message: errorText(err, t) });
    }
  }

  async function onSubmit(values: PackageForm) {
    try {
      const pkg = await api.createPackage(values);
      const customer = lookup.status === "found" ? lookup.box.customer_name : "—";
      setReceived((r) => [{ ...pkg, customer, box: values.po_box_number }, ...r]);
      toast.success(t("toast.packageCreated", { id: pkg.id, box: values.po_box_number }));
      // Reset the form for the next package
      reset();
      setLookup({ status: "idle" });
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
              <div className="flex gap-2">
                <Input
                  dir="ltr"
                  placeholder="BR-10001"
                  invalid={!!errors.po_box_number}
                  {...register("po_box_number", { onChange: () => setLookup({ status: "idle" }) })}
                />
                <Button type="button" variant="secondary" onClick={lookUp} loading={lookup.status === "loading"}>
                  {t("receive.lookup")}
                </Button>
              </div>
            </Field>
            {lookup.status === "found" && (
              <p className="-mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {t("receive.customer")} <strong>{lookup.box.customer_name}</strong>
              </p>
            )}
            {lookup.status === "error" && (
              <p className="-mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{lookup.message}</p>
            )}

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
              <Field label={t("receive.size")} error={errors.size?.message}>
                <Select invalid={!!errors.size} defaultValue="" {...register("size")}>
                  <option value="" disabled>
                    {t("common.choose")}
                  </option>
                  <option value="small">{t("receive.size.small")}</option>
                  <option value="medium">{t("receive.size.medium")}</option>
                  <option value="large">{t("receive.size.large")}</option>
                </Select>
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
                  <img src={api.photoUrl(p.photo_path)} alt="" className="h-14 w-14 rounded-md object-cover" />
                  <div className="text-sm">
                    <p className="font-medium">
                      #{p.id} · <span dir="ltr">{p.box}</span>
                    </p>
                    <p className="text-slate-500">
                      {p.customer} · {t("common.kg", { n: p.weight_kg })} · {t(`receive.size.${p.size}`)}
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
