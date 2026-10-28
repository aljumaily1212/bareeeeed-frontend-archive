"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@/lib/api";
import { MOCK_CUSTOMER_LOGIN } from "@/lib/api/mock";
import { saveSession, useIsCustomer } from "@/lib/auth";
import { USE_MOCK } from "@/lib/config";
import { errorText, useT } from "@/lib/i18n";
import { loginSchema, type LoginForm } from "@/lib/validation";
import { AuthShell } from "@/components/account";
import { Button, Field, Input, buttonClass } from "@/components/common";

export default function CustomerLoginPage() {
  const router = useRouter();
  const { t } = useT();
  const isCustomer = useIsCustomer();
  const [error, setError] = useState("");
  // A staff member typed their account here: show a button to the staff login.
  const [isStaff, setIsStaff] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  // Already logged in as a customer → go to the account.
  useEffect(() => {
    if (isCustomer) router.replace("/account");
  }, [isCustomer, router]);

  async function onSubmit(values: LoginForm) {
    setError("");
    setIsStaff(false);
    try {
      const res = await api.login({ ...values, role: "customer" });
      if (res.role !== "customer") {
        setIsStaff(res.role === "staff");
        setError(t(res.role === "staff" ? "account.login.isStaff" : "account.login.customersOnly"));
        return;
      }
      // The login returns only the token and role; the name comes from /me/address on the account page.
      saveSession({ token: res.access_token, refreshToken: res.refresh_token, user: { id: 0, name: values.phone, phone: values.phone, role: res.role } });
      router.replace("/account");
    } catch (err) {
      setError(errorText(err, t));
    }
  }

  return (
    <AuthShell
      title={t("account.login.title")}
      subtitle={t("account.login.subtitle")}
      footer={
        <>
          {t("account.login.noAccount")}{" "}
          <Link href="/account/register" replace className={buttonClass("secondary", "ms-1")}>
            {t("account.login.register")}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <Field label={t("login.phone")} error={errors.phone?.message}>
          <Input type="tel" inputMode="numeric" dir="ltr" autoComplete="username" placeholder="07XXXXXXXXX" invalid={!!errors.phone} {...register("phone")} />
        </Field>
        <Field label={t("login.password")} error={errors.password?.message}>
          <Input type="password" dir="ltr" autoComplete="current-password" invalid={!!errors.password} {...register("password")} />
        </Field>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        {isStaff && (
          <Button type="button" variant="secondary" className="w-full" onClick={() => router.replace("/login")}>
            {t("account.login.goStaff")}
          </Button>
        )}

        <Button type="submit" loading={isSubmitting} className="w-full">
          {t("login.submit")}
        </Button>
      </form>

      {USE_MOCK && (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
          {t("account.login.mockHint")}{" "}
          <span dir="ltr">
            {MOCK_CUSTOMER_LOGIN.phone} / {MOCK_CUSTOMER_LOGIN.password}
          </span>
        </p>
      )}
    </AuthShell>
  );
}
