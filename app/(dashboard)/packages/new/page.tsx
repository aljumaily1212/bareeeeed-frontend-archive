"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Package as PackageIcon, Phone, Search, Trash2, UserRound } from "lucide-react";
import { api, ApiError, type Package, type PoBox } from "@/lib/api";
import { errorText, useT } from "@/lib/i18n";
import { LIMITS, MAX_PHOTO_MB, packageSchema, type PackageForm } from "@/lib/validation";
import { Button, Card, EmptyState, Field, FieldError, Input, PageHeader } from "@/components/common";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function ReceivePackagePage() {
  const { t } = useT();
  const [fileKey, setFileKey] = useState(0); // changing it clears the file input
  const [preview, setPreview] = useState<string | null>(null);
  const [received, setReceived] = useState<Package[]>([]);
  // Step 1: find the PO box. Step 2 (the rest of the form) opens once we know who owns it.
  const [box, setBox] = useState<PoBox | null>(null);
  const [looking, setLooking] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  // A package registered by mistake, waiting for the delete confirmation.
  const [toDelete, setToDelete] = useState<Package | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    trigger,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PackageForm>({ resolver: zodResolver(packageSchema) });

  // Free the preview URL when the photo changes.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function lookup() {
    setLookupError(null);
    if (!(await trigger("po_box_number"))) return;
    setLooking(true);
    try {
      const found = await api.lookupPoBox(getValues("po_box_number").trim());
      setBox(found);
      setValue("po_box_number", found.number);
    } catch (err) {
      setBox(null);
      setLookupError(err instanceof ApiError && err.status === 404 ? t("receive.notFound") : errorText(err, t));
    } finally {
      setLooking(false);
    }
  }

  async function onSubmit(values: PackageForm) {
    if (!box) return;
    try {
      const pkg = await api.createPackage(values);
      setReceived((r) => [pkg, ...r]);
      toast.success(t("toast.packageCreated", { id: pkg.id, box: pkg.po_box_number }));
      // Ready for the next package: same customer, empty weight/size/photo.
      reset({ po_box_number: box.number, weight_kg: NaN, size: "" }); // NaN = empty number input
      setBox({ ...box, packages_waiting: box.packages_waiting + 1 });
      setPreview(null);
      setFileKey((k) => k + 1);
    } catch (err) {
      toast.error(errorText(err, t));
    }
  }

  // DELETE /packages/{id}: only while the package is still in the warehouse (the API checks it too).
  async function deletePackage(e: React.MouseEvent) {
    e.preventDefault(); // keep the dialog open until the request finishes
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.deletePackage(toDelete.id);
      setReceived((r) => r.filter((p) => p.id !== toDelete.id));
      if (box && box.number === toDelete.po_box_number) setBox({ ...box, packages_waiting: Math.max(0, box.packages_waiting - 1) });
      toast.success(t("toast.packageDeleted", { id: toDelete.id }));
      setToDelete(null);
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setDeleting(false);
    }
  }

  const poBoxField = register("po_box_number", {
    // Typing a different number closes step 2 until the new box is found.
    onChange: () => {
      setLookupError(null);
      if (box) setBox(null);
    },
  });

  return (
    <>
      <PageHeader title={t("receive.title")} description={t("receive.description")} />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <Field label={t("receive.poBox")} hint={t("receive.poBoxHint")}>
              <div className="flex gap-2">
                <Input
                  dir="ltr"
                  placeholder="BRD-100001"
                  maxLength={LIMITS.poBox}
                  invalid={!!errors.po_box_number || !!lookupError}
                  {...poBoxField}
                  onKeyDown={(e) => {
                    // Enter searches the PO box instead of submitting the form.
                    if (e.key === "Enter") {
                      e.preventDefault();
                      lookup();
                    }
                  }}
                />
                <Button type="button" variant="secondary" loading={looking} onClick={lookup} className="shrink-0">
                  {!looking && <Search className="size-4" aria-hidden />}
                  {t("receive.lookup")}
                </Button>
              </div>
              <FieldError error={errors.po_box_number?.message} />
              {lookupError && <span className="block text-xs text-destructive">{lookupError}</span>}
            </Field>

            {box ? (
              <>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm">
                  <span className="flex items-center gap-2 font-semibold text-slate-900">
                    <UserRound className="size-4 text-brand-600" aria-hidden />
                    {box.customer_name}
                  </span>
                  <span className="flex items-center gap-2 text-slate-600">
                    <Phone className="size-4 text-brand-600" aria-hidden />
                    <span dir="ltr">{box.customer_phone}</span>
                  </span>
                  <span className="flex items-center gap-2 text-slate-600">
                    <PackageIcon className="size-4 text-brand-600" aria-hidden />
                    {t("receive.waiting", { n: box.packages_waiting })}
                  </span>
                  {!box.customer_is_active && (
                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                      {t("receive.banned")}
                    </span>
                  )}
                </div>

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
              </>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">{t("receive.lookupFirst")}</p>
            )}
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
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium">
                      #{p.id} · <span dir="ltr">{p.po_box_number}</span>
                    </p>
                    <p className="text-slate-500">
                      {t("common.kg", { n: p.weight_kg })} · <span dir="ltr">{p.size}</span>
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    className="size-8 shrink-0 px-0 text-red-600"
                    aria-label={t("receive.delete", { id: p.id })}
                    title={t("receive.delete", { id: p.id })}
                    onClick={() => setToDelete(p)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && !deleting && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("receive.deleteTitle", { id: toDelete?.id ?? "" })}</AlertDialogTitle>
            <AlertDialogDescription>{t("receive.deleteText")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={deletePackage} disabled={deleting} variant="destructive">
              {deleting && <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
              {t("users.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
