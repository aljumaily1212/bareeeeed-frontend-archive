"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { House, Package, Truck, UserRound } from "lucide-react";
import { api } from "@/lib/api";
import { clearSession, useSession } from "@/lib/auth";
import { USE_MOCK } from "@/lib/config";
import { useT, type MessageKey } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { AccountMenu } from "@/components/account";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Skeleton } from "@/components/skeleton";
import { buttonClass } from "@/components/common";

const NAV: { href: string; label: MessageKey; icon: typeof House }[] = [
  { href: "/account", label: "account.nav.home", icon: House },
  { href: "/account/packages", label: "account.nav.packages", icon: Package },
  { href: "/account/shipments", label: "account.nav.shipments", icon: Truck },
  { href: "/account/profile", label: "account.nav.profile", icon: UserRound },
];

// Login and sign-up live under /account too, but they are open to everyone.
const PUBLIC = ["/account/login", "/account/register"];

/** The customer area: the same things the mobile app does, on the web. Only for customer accounts. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useT();
  const { session, ready } = useSession();
  const isPublic = PUBLIC.includes(pathname);
  const allowed = session?.user.role === "customer";
  const [leaving, setLeaving] = useState(false);
  // The real name and photo come from GET /me (the login only gives the role). Loaded again on every page,
  // so a new photo from the profile page shows up here too.
  // The key includes `allowed`: on a fresh load the session is not known on the first render, so it loads again once it is.
  const { state: profile } = useLoad(() => (allowed && !isPublic ? api.myProfile() : Promise.resolve(null)), `${pathname}|${allowed}`);

  // Not logged in as a customer (or the session expired) → customer login.
  useEffect(() => {
    if (!isPublic && ready && !allowed) router.replace("/account/login");
  }, [isPublic, ready, allowed, router]);

  if (isPublic) return children;

  if (!ready || !allowed || leaving) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-8">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  function logout() {
    setLeaving(true);
    void api.logout(); // reads the refresh token now, before the session is cleared
    clearSession();
    router.replace("/");
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2">
            <Link href="/" className="text-lg">
              <Logo size={32} />
            </Link>
            {USE_MOCK && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">{t("app.mockBadge")}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitch />
            <button onClick={logout} className={buttonClass("danger")}>
              {t("nav.logout")}
            </button>
            <AccountMenu
              name={(profile.status === "success" && profile.data?.name) || session.user.name}
              phone={(profile.status === "success" && profile.data?.phone) || session.user.phone}
              photoUrl={profile.status === "success" ? profile.data?.photo_url : null}
            />
          </div>
        </div>

        {/* Tabs, like the bottom bar of the mobile app. `replace` keeps Back going to the landing page. */}
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto scrollbar-thin px-4 pb-2">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                replace
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${
                  active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="size-4" aria-hidden />
                {t(label)}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 md:py-8">{children}</main>
    </div>
  );
}
