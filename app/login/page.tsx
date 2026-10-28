"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@/lib/api";
import { MOCK_LOGIN } from "@/lib/api/mock";
import { canUseDashboard, saveSession, useSession } from "@/lib/auth";
import { USE_MOCK } from "@/lib/config";
import { errorText, useT } from "@/lib/i18n";
import { loginSchema, type LoginForm } from "@/lib/validation";
import { LanguageSwitch } from "@/components/language-switch";
import { LogoMark, Wordmark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, Field, Input } from "@/components/common";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useT();
  const { session } = useSession();
  const [error, setError] = useState("");
  // A customer typed their account here: show a button to the customer login.
  const [isCustomer, setIsCustomer] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  // Already logged in as staff → go to the dashboard (a logged-in customer can still log in here as staff).
  useEffect(() => {
    if (session && canUseDashboard(session.user.role)) router.replace("/shipments/requests");
  }, [session, router]);

  async function onSubmit(values: LoginForm) {
    setError("");
    setIsCustomer(false);
    try {
      const res = await api.login({ ...values, role: "staff" });
      if (!canUseDashboard(res.role)) {
        setIsCustomer(res.role === "customer");
        setError(t(res.role === "customer" ? "login.isCustomer" : "login.staffOnly"));
        return;
      }
      // The API returns only the token and role, so we keep the phone as the display name.
      saveSession({ token: res.access_token, refreshToken: res.refresh_token, user: { id: 0, name: values.phone, phone: values.phone, role: res.role } });
      router.replace("/shipments/requests");
    } catch (err) {
      setError(errorText(err, t));
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="absolute top-4 end-4 flex gap-2">
        <ThemeToggle />
        <LanguageSwitch />
      </div>

      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <LogoMark size={56} className="mx-auto mb-3 shadow-lg shadow-brand-600/30 rounded-2xl" />
          <h1 className="text-2xl">
            <Wordmark />
          </h1>
          <p className="text-sm text-slate-500">{t("app.subtitle")}</p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <Field label={t("login.phone")} error={errors.phone?.message}>
            <Input
              type="tel"
              inputMode="numeric"
              dir="ltr"
              autoComplete="username"
              placeholder="07XXXXXXXXX"
              invalid={!!errors.phone}
              {...register("phone")}
            />
          </Field>
          <Field label={t("login.password")} error={errors.password?.message}>
            <Input
              type="password"
              dir="ltr"
              autoComplete="current-password"
              invalid={!!errors.password}
              {...register("password")}
            />
          </Field>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          {isCustomer && (
            <Button type="button" variant="secondary" className="w-full" onClick={() => router.replace("/account/login")}>
              {t("login.goCustomer")}
            </Button>
          )}

          <Button type="submit" loading={isSubmitting} className="w-full">
            {t("login.submit")}
          </Button>
        </form>

        {USE_MOCK && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
            {t("login.mockHint")}{" "}
            <span dir="ltr">
              {MOCK_LOGIN.phone} / {MOCK_LOGIN.password}
            </span>
          </p>
        )}
      </div>
    </main>
  );
}
