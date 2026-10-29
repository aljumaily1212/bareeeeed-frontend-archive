"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { saveSession, useIsCustomer } from "@/lib/auth";
import { errorText, useT } from "@/lib/i18n";
import { LIMITS, registerSchema, type RegisterForm } from "@/lib/validation";
import { AuthShell } from "@/components/account";
import { Button, Field, FieldError, Input, buttonClass } from "@/components/common";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useT();
  const isCustomer = useIsCustomer();
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  useEffect(() => {
    if (isCustomer) router.replace("/account");
  }, [isCustomer, router]);

  async function onSubmit({ name, phone, password }: RegisterForm) {
    setError("");
    try {
      // Sign-up gives back the PO box but no token, so we log in right after with the same phone and password.
      const created = await api.register({ name, phone, password });
      const res = await api.login({ phone, password, role: "customer" });
      saveSession({ token: res.access_token, refreshToken: res.refresh_token, user: { ...created.user, role: res.role } });
      toast.success(t("toast.registered", { box: created.po_box_number }));
      router.replace("/account");
    } catch (err) {
      setError(errorText(err, t));
    }
  }

  return (
    <AuthShell
      title={t("account.register.title")}
      subtitle={t("account.register.subtitle")}
      footer={
        <>
          {t("account.register.haveAccount")}{" "}
          <Link href="/account/login" replace className={buttonClass("secondary", "ms-1")}>
            {t("account.register.login")}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <Field label={t("users.form.name")} error={errors.name?.message}>
          <Input autoComplete="name" invalid={!!errors.name} maxLength={LIMITS.name} {...register("name")} />
        </Field>
        <Field label={t("login.phone")} error={errors.phone?.message}>
          <Input type="tel" inputMode="numeric" dir="ltr" autoComplete="tel" placeholder="07XXXXXXXXX" invalid={!!errors.phone} {...register("phone")} />
        </Field>
        <Field label={t("login.password")} error={errors.password?.message} hint={t("users.form.passwordHint")}>
          <Input type="password" dir="ltr" autoComplete="new-password" invalid={!!errors.password} maxLength={LIMITS.password} {...register("password")} />
        </Field>
        <Field label={t("users.form.confirmPassword")} error={errors.confirm?.message}>
          <Input type="password" dir="ltr" autoComplete="new-password" invalid={!!errors.confirm} {...register("confirm")} />
        </Field>

        <div>
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" className="mt-0.5 size-4 accent-brand-600" {...register("agree")} />
            <span>
              {t("account.register.agree")}{" "}
              <Link href="/rules" target="_blank" className="font-medium text-brand-600 hover:underline">
                {t("rules.link")}
              </Link>
            </span>
          </label>
          <FieldError error={errors.agree?.message} />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        <Button type="submit" loading={isSubmitting} className="w-full">
          {t("account.register.submit")}
        </Button>
      </form>
    </AuthShell>
  );
}
