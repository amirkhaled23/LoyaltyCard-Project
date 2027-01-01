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
  metadataBase: new URL("https://seal-eg.vercel.app"),
  title: "Seal — Digital Loyalty Cards for Local Businesses",
  description:
    "Turn every visit into a reason to come back. Digital loyalty cards, QR stamping, automated wallet alerts, and customer insights — no app required.",
  openGraph: {
    title: "Seal — Turn Every Visit Into a Reason to Come Back",
    description:
      "Reward your customers, build stronger relationships, and grow repeat visits from one simple digital loyalty platform.",
    type: "website",
    siteName: "Seal",
    url: "https://seal-eg.vercel.app",
  },
  twitter: {
    card: "summary_large_image",
    title: "Seal — Digital Loyalty Cards for Local Businesses",
    description:
      "Digital loyalty cards, QR stamping, and repeat-visit analytics — no app required.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F7F3EF",
};

const LANG_INIT_SCRIPT = `(function(){try{var p=location.pathname;var c=p.indexOf("/j/")===0||p.indexOf("/c/")===0?"stamp_card_lang":"stamp_lang";var m=document.cookie.match(new RegExp("(?:^|; )"+c+"=(ar|en)"));if(!m&&c==="stamp_lang"){m=document.cookie.match(/(?:^|; )stamp_card_lang=(ar|en)/);}if(m&&m[1]==="ar"){document.documentElement.lang="ar";document.documentElement.dir="rtl";}}catch(e){}})();`;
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
