import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { Toaster } from "@/components/toaster";
import { DEFAULT_LOCALE, LocaleSync, localeBootScript } from "@/lib/i18n";
import "./globals.css";

// One font for both Arabic and English.
const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Bareeeeed Dashboard",
  description: "Warehouse staff dashboard for Bareeeeed — US PO box & shipping to Iraq",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // lang/dir are set from the saved language before paint (script) and kept in sync (LocaleSync).
    <html lang={DEFAULT_LOCALE} dir="rtl" className={`${plexArabic.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: localeBootScript }} />
      </head>
      <body className="min-h-full font-sans">
        <LocaleSync />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
