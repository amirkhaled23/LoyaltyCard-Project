"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

export type Language = "en" | "ar";

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  isRtl: boolean;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
  isRtl: false,
});

const STORAGE_KEY = "stamp_lang";
export const LANG_COOKIE = "stamp_lang";
/** Customer pages keep their own choice: the shop's dashboard language must not
 *  decide what a customer sees when they scan the QR. */
export const CARD_LANG_COOKIE = "stamp_card_lang";

export function LanguageProvider({
  children,
  initialLang = "en",
  cookieName = LANG_COOKIE,
  syncFromCookie = false,
}: {
  children: ReactNode;
  initialLang?: Language;
  cookieName?: string;
  /** Read cookie on mount when the wrapping layout is statically prerendered. */
  syncFromCookie?: boolean;
}) {
  // English is the default. Arabic only after someone picks it, and the choice
  // is stored in a cookie so the server renders the same language first paint.
  const [lang, setLangState] = useState<Language>(initialLang);

  useEffect(() => {
    if (!syncFromCookie) return;
    if (
      cookieName === LANG_COOKIE &&
      typeof window !== "undefined" &&
      (window.location.pathname.startsWith("/c/") ||
        window.location.pathname.startsWith("/j/"))
    ) {
      return;
    }
    const match = document.cookie.match(
      new RegExp(`(?:^|; )${cookieName}=(ar|en)`)
    );
    if (match && (match[1] === "ar" || match[1] === "en") && match[1] !== lang) {
      setLangState(match[1]);
    }
    // Only sync once on mount from the persisted cookie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (
      cookieName === LANG_COOKIE &&
      typeof window !== "undefined" &&
      (window.location.pathname.startsWith("/c/") ||
        window.location.pathname.startsWith("/j/"))
    ) {
      return;
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
    document.cookie = `${cookieName}=${lang}; path=/; max-age=31536000; samesite=lax`;
  }, [lang, cookieName]);

  const setLang = (next: Language) => {
    document.cookie = `${cookieName}=${next}; path=/; max-age=31536000; samesite=lax`;
    setLangState(next);
  };
  const toggleLang = () =>
    setLangState((prev) => {
      const next = prev === "en" ? "ar" : "en";
      document.cookie = `${cookieName}=${next}; path=/; max-age=31536000; samesite=lax`;
      return next;
    });

  return (
    <LanguageContext.Provider
      value={{ lang, setLang, toggleLang, isRtl: lang === "ar" }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, toggleLang } = useLanguage();
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        toggleLang();
        // Server-rendered copy (join page headings, metadata) follows the cookie.
        router.refresh();
      }}
      aria-label={lang === "en" ? "Switch to Arabic" : "Switch to English"}
      className={`inline-flex items-center justify-center gap-1.5 h-11 min-w-[44px] px-3.5 rounded-full border border-[#EAE4DC] bg-white/90 text-[13px] font-medium text-[#1C1917] shadow-[0_1px_2px_rgba(28,25,23,0.04)] hover:border-[#A8532A]/40 hover:bg-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A8532A] ${className}`}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-[#A8532A]"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
        <path d="M2 12h20" />
      </svg>
      <span>{lang === "en" ? "عربي" : "EN"}</span>
    </button>
  );
}
