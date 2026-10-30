"use client";

import { usePathname } from "next/navigation";
import { useT, type MessageKey } from "@/lib/i18n";

const TITLES: Record<string, MessageKey> = {
  "/tutorial": "tutorial.badge",
  "/rules": "rules.link",
  "/login": "landing.nav.staff",
  "/account": "account.nav.home",
  "/account/login": "account.login.title",
  "/account/register": "account.register.title",
  "/account/packages": "account.nav.packages",
  "/account/shipments": "account.nav.shipments",
  "/account/profile": "account.nav.profile",
  "/packages/new": "nav.receive",
  "/shipments/requests": "nav.requests",
  "/shipments/board": "nav.board",
  "/shipments/assign": "nav.assign",
  "/deliveries/failures": "nav.failures",
  "/warehouses": "nav.warehouses",
  "/rates": "nav.rates",
  "/analytics": "nav.analytics",
  "/users": "nav.users",
};

export function TitleSync() {
  const pathname = usePathname();
  const { t } = useT();
  const key = TITLES[pathname];
  return <title>{key ? `${t(key)} · ${t("app.name")}` : t("app.name")}</title>;
}
