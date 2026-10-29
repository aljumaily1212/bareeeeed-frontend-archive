"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { canUseDashboard, clearSession, useSession } from "@/lib/auth";
import { USE_MOCK } from "@/lib/config";
import { useT, type MessageKey } from "@/lib/i18n";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Skeleton } from "@/components/skeleton";
import { WarehouseSelect } from "@/components/warehouse";
import { buttonClass } from "@/components/common";

const NAV: { href: string; label: MessageKey }[] = [
  { href: "/packages/new", label: "nav.receive" },
  { href: "/shipments/requests", label: "nav.requests" },
  { href: "/shipments/board", label: "nav.board" },
  { href: "/shipments/assign", label: "nav.assign" },
  { href: "/deliveries/failures", label: "nav.failures" },
  { href: "/warehouses", label: "nav.warehouses" },
  { href: "/rates", label: "nav.rates" },
  { href: "/analytics", label: "nav.analytics" },
  { href: "/users", label: "nav.users" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useT();
  const { session, ready } = useSession();
  const allowed = !!session && canUseDashboard(session.user.role);
  // True while logging out on purpose, so nothing else flashes before we reach /login.
  const [leaving, setLeaving] = useState(false);

  // Not logged in, session expired (the API answered 401 and axios cleared the session),
  // or not a staff account → straight back to the login page (scope: "a 401 sends the user back to login").
  useEffect(() => {
    if (ready && !allowed) router.replace("/login");
  }, [ready, allowed, router]);

  // While we don't know yet, or while we are on our way to /login, show the skeleton.
  if (!ready || leaving || !allowed) {
    return (
      <div className="flex min-h-screen">
        <Skeleton className="hidden h-screen w-60 rounded-none md:block" />
        <div className="flex-1 space-y-4 p-8">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-80" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  function logout() {
    setLeaving(true);
    void api.logout(); // reads the refresh token now, before the session is cleared
    clearSession();
    router.replace("/login");
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:border-b-0 md:border-e">
        <div className="flex items-center justify-between gap-2 px-4 py-4 md:px-5">
          {/* `replace`: moving inside the dashboard doesn't add history, so Back returns to the landing page */}
          <Link href="/shipments/requests" replace className="text-lg">
            <Logo size={32} />
          </Link>
          {USE_MOCK && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
              {t("app.mockBadge")}
            </span>
          )}
        </div>

        {/* The warehouse this staff member works in: the board and Assign driver show only its shipments. */}
        <div className="px-4 pb-3 md:px-5">
          <WarehouseSelect />
        </div>

        <nav className="flex gap-1 overflow-x-auto scrollbar-thin px-2 pb-2 md:flex-col md:px-3">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                replace
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${
                  active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {t(item.label)}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto hidden border-t border-slate-200 px-5 py-4 md:block">
          <p className="truncate text-sm font-medium">{session.user.name}</p>
          <p className="text-xs text-slate-500">{t("nav.staff")}</p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <button onClick={logout} className={buttonClass("danger")}>
              {t("nav.logout")}
            </button>
            <div className="flex gap-2">
              <ThemeToggle />
              <LanguageSwitch />
            </div>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Small screens: user, language and logout in a top bar */}
        <div className="flex items-center justify-end gap-3 border-b border-slate-200 bg-white px-4 py-2 text-sm md:hidden">
          <span className="text-slate-600">{session.user.name}</span>
          <ThemeToggle />
          <LanguageSwitch />
          <button onClick={logout} className="text-red-600">
            {t("nav.logout")}
          </button>
        </div>
        <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
