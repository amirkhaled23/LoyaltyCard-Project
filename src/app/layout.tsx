import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { IBM_Plex_Sans_Arabic, Alexandria } from "next/font/google";
import { LanguageProvider, type Language } from "@/lib/i18n";
import "./globals.css";

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-sans-ar",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const alexandria = Alexandria({
  variable: "--font-display-ar",
  subsets: ["arabic", "latin"],
  weight: ["600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Seal Cards — Digital Loyalty Cards for Your Shop",
  description:
    "No app, no paper. Customers scan a QR code, enter their name & phone, and keep their loyalty card.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FBF8F4",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The language is read on the server so lang/dir are right on the first paint
  // and do not flip when React hydrates.
  const cookieStore = await cookies();
  const lang: Language =
    cookieStore.get("stamp_lang")?.value === "ar" ? "ar" : "en";

  return (
    <html
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      className={`${ibmPlexSansArabic.variable} ${alexandria.variable}`}
    >
      <body className="min-h-dvh bg-[#FBF8F4] text-[#1C1917] font-sans antialiased overflow-x-hidden">
        <LanguageProvider initialLang={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
