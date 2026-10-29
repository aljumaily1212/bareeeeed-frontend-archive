"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Popover } from "radix-ui";
import { UserRound } from "lucide-react";
import { api, type Package } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { shortDate } from "@/components/common";
import { LanguageSwitch } from "@/components/language-switch";
import { LogoMark, Wordmark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

/** Frame for the customer login and sign-up pages: logo, title, the form, and a link under it. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="absolute top-4 end-4 flex gap-2">
        <ThemeToggle />
        <LanguageSwitch />
      </div>

      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-block">
            <LogoMark size={56} className="mx-auto mb-3 rounded-2xl shadow-lg shadow-brand-600/30" />
            <span className="text-2xl">
              <Wordmark />
            </span>
          </Link>
          <h1 className="mt-4 text-xl font-semibold">{title}</h1>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        {children}
        {footer && <p className="mt-4 text-center text-sm text-slate-600">{footer}</p>}
      </div>
    </main>
  );
}

/** A package with its photo, weight, size and status (home page, My packages, and inside each shipment). */
export function PackageInfo({ pkg, showStatus = true }: { pkg: Package; showStatus?: boolean }) {
  const { t, locale } = useT();
  return (
    <div className="flex min-w-0 items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={api.photoUrl(pkg.photo_url)} alt="" className="size-14 shrink-0 rounded-lg border border-slate-200 object-cover" />
      <div className="min-w-0 text-sm">
        <p className="font-medium">#{pkg.id}</p>
        <p className="text-slate-500">
          {t("common.kg", { n: pkg.weight_kg })} · <span dir="ltr">{pkg.size}</span>
        </p>
        <p className="text-xs text-slate-400">{shortDate(pkg.arrived_at, locale)}</p>
      </div>
      {showStatus && (
        <span
          className={`ms-auto whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
            pkg.status === "arrived" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
          }`}
        >
          {t(`packageStatus.${pkg.status}`)}
        </span>
      )}
    </div>
  );
}

/** The customer's profile picture, or their first letter when there is none. */
export function Avatar({ name, photoUrl, size = 48 }: { name: string; photoUrl?: string | null; size?: number }) {
  const style = { width: size, height: size };
  if (photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={api.photoUrl(photoUrl)} alt="" style={style} className="shrink-0 rounded-full border border-slate-200 object-cover" />;
  }
  return (
    <span
      style={{ ...style, fontSize: size * 0.4 }}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700"
      aria-hidden
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/**
 * The account circle in the header: the photo, or the first letter of the name. Hovering (or tapping, on a
 * phone) opens a small card with the full name, the phone number and a link to the account page.
 */
export function AccountMenu({ name, phone, photoUrl }: { name: string; phone: string; photoUrl?: string | null }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  // A short wait before closing, so the mouse can move from the circle onto the card.
  const closing = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = () => {
    if (closing.current) clearTimeout(closing.current);
    setOpen(true);
  };
  const hide = () => {
    closing.current = setTimeout(() => setOpen(false), 150);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={t("account.menu")}
        onMouseEnter={show}
        onMouseLeave={hide}
        className="rounded-full outline-none ring-brand-200 transition-shadow hover:ring-2 focus-visible:ring-2 data-[state=open]:ring-2"
      >
        <Avatar name={name} photoUrl={photoUrl} size={36} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          onMouseEnter={show}
          onMouseLeave={hide}
          // Opening on hover must not move the keyboard focus into the card.
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="z-50 w-64 rounded-xl outline-none bg-popover p-4 text-popover-foreground shadow-lg ring-1 ring-foreground/10 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <div className="flex items-center gap-3">
            <Avatar name={name} photoUrl={photoUrl} size={44} />
            <div className="min-w-0">
              <p className="truncate font-semibold" dir="auto">
                {name}
              </p>
              <p className="text-sm text-muted-foreground">
                <span dir="ltr">{phone}</span>
              </p>
            </div>
          </div>
          <Link
            href="/account/profile"
            replace
            onClick={() => setOpen(false)}
            className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
          >
            <UserRound className="size-4" aria-hidden />
            {t("account.nav.profile")}
          </Link>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
