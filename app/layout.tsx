import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { Toaster } from "@/components/toaster";
import { bootScript, DEFAULT_LOCALE } from "@/lib/boot";
import { LocaleSync } from "@/lib/i18n";
import { ThemeSync } from "@/lib/theme";
import { TitleSync } from "@/components/title-sync";
import "./globals.css";

// One font for both Arabic and English.
const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

// No title here: TitleSync writes each page's own <title> in the chosen language.
export const metadata: Metadata = {
  description: "عنوانك الأمريكي الخاص: اشترِ من المتاجر الأمريكية، ونوصل طرودك لباب بيتك بالعراق. Your own US address, delivered to your door in Iraq.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // lang/dir and the dark class are set before paint (script) and kept in sync (LocaleSync, ThemeSync).
    <html lang={DEFAULT_LOCALE} dir="rtl" className={`${plexArabic.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="min-h-full font-sans">
        <LocaleSync />
        <ThemeSync />
        <TitleSync />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
