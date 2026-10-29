"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Banknote, Check, PackageCheck } from "lucide-react";
import { api, type CityRate } from "@/lib/api";
import { cityName } from "@/lib/display";
import { pinInCity, type Pin } from "@/lib/geo";
import { errorText, useT } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { LIMITS, shippingSchema, type ShippingForm } from "@/lib/validation";
import { PackageInfo } from "@/components/account";
import { MapPicker } from "@/components/map-picker";
import { CardsSkeleton } from "@/components/skeleton";
import { Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, Select, money } from "@/components/common";

export default function MyPackagesPage() {
  const { t } = useT();
  const { state, reload } = useLoad(async () => {
    const [packages, rates] = await Promise.all([api.myPackages(), api.getPublicRates()]);
    return { packages, rates };
  });
  const [selected, setSelected] = useState<number[]>([]);

  const header = <PageHeader title={t("account.packages.title")} description={t("account.packages.description")} />;

  if (state.status === "loading") return <>{header}<CardsSkeleton /></>;
  if (state.status === "error") return <>{header}<ErrorState message={errorText(state.error, t)} onRetry={reload} /></>;

  const { packages, rates } = state.data;
  if (packages.length === 0) {
    return (
      <>
        {header}
        <EmptyState title={t("account.packages.empty")} description={t("account.packages.emptyHint")} />
      </>
    );
  }

  const toggle = (id: number) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  // Only packages still in the warehouse can be shipped (business rule 3).
  const weight = Math.round(packages.filter((p) => selected.includes(p.id)).reduce((sum, p) => sum + p.weight_kg, 0) * 100) / 100;

  return (
    <>
      {header}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <ul className="space-y-2">
          {packages.map((p) => {
            const canShip = p.status === "arrived";
            const checked = selected.includes(p.id);
            return (
              <li key={p.id}>
                <label
                  className={`flex items-center gap-3 rounded-xl border bg-white p-3 ${
                    checked ? "border-brand-400 ring-2 ring-brand-100" : "border-slate-200"
                  } ${canShip ? "cursor-pointer" : "opacity-70"}`}
                >
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-brand-600"
                    checked={checked}
                    disabled={!canShip}
                    onChange={() => toggle(p.id)}
                    aria-label={t("account.packages.select", { id: p.id })}
                  />
                  <div className="min-w-0 flex-1">
                    <PackageInfo pkg={p} />
                  </div>
                </label>
              </li>
            );
          })}
        </ul>

        <RequestShipping packageIds={selected} weight={weight} rates={rates} />
      </div>
    </>
  );
}

/** Space under the sticky header of the customer area (px). */
const STICKY_TOP = 144;

/** City + address in Iraq with its map pin, the price for the chosen packages, then POST /shipments. */
function RequestShipping({ packageIds, weight, rates }: { packageIds: number[]; weight: number; rates: CityRate[] }) {
  const router = useRouter();
  const { t, locale } = useT();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ShippingForm>({ resolver: zodResolver(shippingSchema), defaultValues: { city: rates[0]?.city ?? "", address: "" } });
  const city = useWatch({ control, name: "city" });
  // The pin belongs to the city it was dropped in: picking another city starts without a pin.
  const [dropped, setDropped] = useState<{ city: string; pin: Pin } | null>(null);
  const pin = dropped?.city === city ? dropped.pin : null;
  const [pinError, setPinError] = useState("");

  // Sticky next to the list. Under the header when it fits on the screen; when it is taller (with the map),
  // it sticks by its bottom instead, so the page scrolls normally and the button always comes into view.
  const cardRef = useRef<HTMLDivElement>(null);
  const [stickyTop, setStickyTop] = useState(STICKY_TOP);
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const update = () => setStickyTop(Math.min(STICKY_TOP, window.innerHeight - el.offsetHeight - 16));
    const observer = new ResizeObserver(update); // also runs once right away
    observer.observe(el);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  const cityLabel = (c: string) => {
    const rate = rates.find((r) => r.city === c);
    return rate ? cityName(rate, locale) : c;
  };

  function dropPin(p: Pin) {
    setDropped({ city, pin: p });
    setPinError(pinInCity(p, city) ? "" : t("map.pinOutside", { city: cityLabel(city) }));
  }

  // The price from the API for this weight and city (the same quote the mobile app shows).
  const { state: quote } = useLoad(
    () => (weight > 0 && city ? api.quote(weight, city) : Promise.resolve(null)),
    `${weight}|${city}`,
  );

  async function onSubmit(values: ShippingForm) {
    if (packageIds.length === 0) {
      toast.error(t("account.ship.pickFirst"));
      return;
    }
    if (!pin) return setPinError(t("map.pinRequired"));
    if (!pinInCity(pin, values.city)) return setPinError(t("map.pinOutside", { city: cityLabel(values.city) }));
    try {
      const shipment = await api.requestShipping({
        package_ids: packageIds,
        city: values.city,
        address: values.address,
        latitude: pin.latitude,
        longitude: pin.longitude,
        payment_method: "cash",
      });
      toast.success(t("toast.shippingRequested", { id: shipment.id }));
      router.replace("/account/shipments");
    } catch (err) {
      toast.error(errorText(err, t));
    }
  }

  return (
    <div ref={cardRef} className="h-fit lg:sticky" style={{ top: stickyTop }}>
      <Card>
        <h2 className="font-semibold">{t("account.ship.title")}</h2>
        <p className="mb-4 text-sm text-slate-500">
          {packageIds.length === 0
            ? t("account.ship.pickFirst")
            : t("account.packages.selected", { n: packageIds.length, kg: weight })}
        </p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Field label={t("account.ship.city")} error={errors.city?.message}>
            <Select {...register("city")}>
              {rates.map((r) => (
                <option key={r.city} value={r.city}>
                  {cityName(r, locale)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("account.ship.address")} error={errors.address?.message}>
            <Input placeholder={t("account.ship.addressHint")} invalid={!!errors.address} maxLength={LIMITS.address} {...register("address")} />
          </Field>
          {/* Not a <label> like the fields above: a click on the map would be passed on to the "My location" button. */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">{t("map.pin")}</p>
            <MapPicker city={city} value={pin} onChange={dropPin} />
            <p className={`text-xs ${pinError ? "text-destructive" : "text-muted-foreground"}`}>{pinError || t("map.pinHint")}</p>
          </div>

          {/* Payment: cash on delivery is the only method for now. */}
          <div>
            <p className="mb-2 text-sm font-medium">{t("payment.label")}</p>
            <div className="flex items-center gap-3 rounded-lg border-2 border-brand-600 bg-brand-50 p-3">
              <Banknote className="size-5 text-brand-700" aria-hidden />
              <span className="flex-1">
                <span className="block text-sm font-semibold text-brand-800">{t("payment.cash")}</span>
                <span className="block text-xs text-brand-700">{t("payment.cashHint")}</span>
              </span>
              <Check className="size-5 text-brand-700" aria-hidden />
            </div>
            <p className="mt-1 text-xs text-slate-500">{t("payment.onlyCash")}</p>
          </div>
          {packageIds.length > 1 && (
            <p className="flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">
              <PackageCheck className="size-4 shrink-0" aria-hidden />
              {t("box.customerHint", { n: packageIds.length })}
            </p>
          )}
          {packageIds.length > 0 && (
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="text-slate-500">{t("account.ship.price")}</p>
              {quote.status === "success" && quote.data ? (
                <>
                  <p className="text-xs text-slate-500">
                    <span dir="ltr">
                      {quote.data.weight_kg} kg × {money(quote.data.price_per_kg, locale)} + {money(quote.data.delivery_fee, locale)}
                    </span>
                  </p>
                  <p className="mt-1 text-xl font-semibold">
                    <span dir="ltr">{money(quote.data.price, locale)}</span>
                  </p>
                </>
              ) : quote.status === "error" ? (
                <p className="text-red-600">{errorText(quote.error, t)}</p>
              ) : (
                <p className="mt-1 h-7 w-28 animate-pulse rounded bg-slate-200" aria-hidden />
              )}
              <p className="mt-2 text-xs text-slate-400">{t("account.ship.priceHint")}</p>
            </div>
          )}

          <Button type="submit" loading={isSubmitting} disabled={packageIds.length === 0} className="w-full">
            {t("account.ship.submit")}
          </Button>
        </form>
      </Card>
    </div>
  );
}
