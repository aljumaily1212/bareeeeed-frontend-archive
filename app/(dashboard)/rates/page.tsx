"use client";

import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api, type CityRate } from "@/lib/api";
import { cityName } from "@/lib/display";
import { errorText, useT } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { ratesSchema, type RatesForm as RatesFormValues } from "@/lib/validation";
import { FormSkeleton } from "@/components/skeleton";
import { Button, Card, ErrorState, Field, FieldError, Input, PageHeader, Select, money } from "@/components/common";

export default function RatesPage() {
  const { t } = useT();
  const { state, reload } = useLoad(() => api.getRates());

  const header = <PageHeader title={t("rates.title")} description={t("rates.description")} />;

  if (state.status === "loading") return <>{header}<FormSkeleton fields={5} /></>;
  if (state.status === "error") return <>{header}<ErrorState message={errorText(state.error, t)} onRetry={reload} /></>;

  return (
    <>
      {header}
      <RatesForm initial={state.data} />
    </>
  );
}

// Grid: city | price per kg | delivery fee | remove button
const ROW = "grid grid-cols-[1fr_96px_96px_40px] items-start gap-2 sm:grid-cols-[1fr_140px_140px_40px] sm:gap-3";

function RatesForm({ initial }: { initial: CityRate[] }) {
  const { t } = useT();
  const [saved, setSaved] = useState<CityRate[]>(initial);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RatesFormValues>({ resolver: zodResolver(ratesSchema), defaultValues: { cities: initial } });
  const { fields, append, remove } = useFieldArray({ control, name: "cities" });

  async function onSubmit(values: RatesFormValues) {
    try {
      const result = await api.updateRates(values.cities);
      setSaved(result);
      reset({ cities: result });
      toast.success(t("toast.ratesSaved"));
    } catch (err) {
      toast.error(errorText(err, t));
    }
  }

  const numberInput = { type: "number", min: "0", step: "1", inputMode: "numeric" } as const;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Card>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-3">
            <div className={`${ROW} text-xs font-medium text-slate-500`}>
              <span>{t("rates.city")}</span>
              <span>{t("rates.pricePerKg")}</span>
              <span>{t("rates.deliveryFee")}</span>
              <span />
            </div>
            {fields.map((field, i) => {
              const rowErrors = errors.cities?.[i];
              return (
                <div key={field.id} className={ROW}>
                  <div>
                    <Input aria-label={t("rates.city")} invalid={!!rowErrors?.city} {...register(`cities.${i}.city`)} />
                    <FieldError error={rowErrors?.city?.message} />
                  </div>
                  <div>
                    <Input
                      aria-label={t("rates.pricePerKg")}
                      {...numberInput}
                      invalid={!!rowErrors?.price_per_kg}
                      {...register(`cities.${i}.price_per_kg`, { valueAsNumber: true })}
                    />
                    <FieldError error={rowErrors?.price_per_kg?.message} />
                  </div>
                  <div>
                    <Input
                      aria-label={t("rates.deliveryFee")}
                      {...numberInput}
                      invalid={!!rowErrors?.delivery_fee}
                      {...register(`cities.${i}.delivery_fee`, { valueAsNumber: true })}
                    />
                    <FieldError error={rowErrors?.delivery_fee?.message} />
                  </div>
                  <Button
                    type="button"
                    variant="danger"
                    className="!px-2"
                    aria-label={t("rates.remove", { city: field.city })}
                    onClick={() => remove(i)}
                  >
                    ✕
                  </Button>
                </div>
              );
            })}
            <FieldError error={errors.cities?.root?.message ?? errors.cities?.message} />
            <Button type="button" variant="ghost" onClick={() => append({ city: "", price_per_kg: NaN, delivery_fee: NaN })}>
              + {t("rates.addCity")}
            </Button>
          </div>

          <Button type="submit" className="mt-6" loading={isSubmitting}>
            {t("rates.save")}
          </Button>
        </form>
      </Card>

      {/* key: start fresh when the saved rates change */}
      <PriceCheck key={JSON.stringify(saved)} rates={saved} />
    </div>
  );
}

/** Business rule 4: price = weight × city rate + that city's delivery fee. Uses the last saved rates. */
function PriceCheck({ rates }: { rates: CityRate[] }) {
  const { t, locale } = useT();
  const [city, setCity] = useState(rates[0]?.city ?? "");
  const [weight, setWeight] = useState("2");
  const rate = rates.find((c) => c.city === city);
  const w = Number(weight);
  const valid = rate !== undefined && weight !== "" && Number.isFinite(w) && w > 0;

  return (
    <Card className="h-fit">
      <h2 className="font-semibold">{t("rates.check")}</h2>
      <p className="mb-4 text-xs text-slate-500">{t("rates.checkHint")}</p>
      <div className="space-y-3">
        <Field label={t("rates.city")}>
          <Select value={city} onChange={(e) => setCity(e.target.value)}>
            {rates.map((c) => (
              <option key={c.city} value={c.city}>
                {cityName(c, locale)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("receive.weight")}>
          <Input type="number" min="0" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </Field>
      </div>
      {valid ? (
        <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
          <p className="text-slate-500" dir="ltr">
            {w} kg × {money(rate.price_per_kg, locale)} + {money(rate.delivery_fee, locale)}
          </p>
          <p className="mt-1 text-xl font-semibold" dir="ltr">
            {money(Math.round(w * rate.price_per_kg + rate.delivery_fee), locale)}
          </p>
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-500">{t("rates.checkInvalid")}</p>
      )}
    </Card>
  );
}
