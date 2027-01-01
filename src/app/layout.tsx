import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Alexandria } from "next/font/google";
import { LanguageProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import "./globals.css";

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-sans-ar",
  subsets: ["arabic", "latin"],
  weight: ["400", "600"],
  display: "swap",
});

const alexandria = Alexandria({
  variable: "--font-display-ar",
  subsets: ["arabic", "latin"],
  preload: true,
  display: "swap",
});

export const metadata: Metadata = {
  title: "Seal — Digital Loyalty Cards for Your Shop",
  description:
    "No app, no paper. Customers scan a QR code, enter their name & phone, and keep their loyalty card.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FBF8F4",
};

const LANG_INIT_SCRIPT = `(function(){try{var p=location.pathname;var c=p.indexOf("/j/")===0||p.indexOf("/c/")===0?"stamp_card_lang":"stamp_lang";var m=document.cookie.match(new RegExp("(?:^|; )"+c+"=(ar|en)"));if(m&&m[1]==="ar"){document.documentElement.lang="ar";document.documentElement.dir="rtl";}}catch(e){}})();`;
const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("seal_theme");if(!t){var m=document.cookie.match(/(?:^|; )seal_theme=(dark|light)/);if(m)t=m[1];}if(t==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark";}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${ibmPlexSansArabic.variable} ${alexandria.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANG_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-[#FBF8F4] text-[#1C1917] font-sans antialiased overflow-x-hidden">
        <LanguageProvider initialLang="en" syncFromCookie>
          <ThemeProvider>{children}</ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
