"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { LogoutButton } from "@/components/LogoutButton";

/**
 * Owner dashboard navigation ordered by workflow:
 * Overview -> Customers -> Card design -> Counter tools -> Account.
 */
const SECTIONS = [
  { href: "/app/analytics", en: "Analytics", ar: "التحليلات" },
  { href: "/app/members", en: "Customers", ar: "العملاء" },
  { href: "/app/messages", en: "Messages", ar: "الرسائل" },
  { href: "/app/programs", en: "Card", ar: "الكارت" },
  { href: "/app/wallet", en: "Wallet card", ar: "كارت المحفظة" },
  { href: "/app/qr", en: "Print QR", ar: "اطبع الكود" },
  { href: "/app/staff", en: "Staff screen", ar: "شاشة الكاشير" },
  { href: "/app/billing", en: "Plan", ar: "الباقة" },
  { href: "/app/settings", en: "Settings", ar: "الإعدادات" },
] as const;

export function AppNav() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [more, setMore] = useState({ start: false, end: false });

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const syncMore = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    // scrollLeft runs negative in Arabic (RTL), so measure the distance moved
    // rather than the signed value.
    const moved = Math.abs(el.scrollLeft);
    setMore({
      start: moved > 4,
      end: moved + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 768px)").matches
    ) {
      const active = el?.querySelector<HTMLElement>('[aria-current="page"]');
      active?.scrollIntoView({ inline: "center", block: "nearest" });
    }
    syncMore();
    window.addEventListener("resize", syncMore);
    return () => window.removeEventListener("resize", syncMore);
  }, [pathname, lang, syncMore]);

  const fade = lang === "ar" ? "to left" : "to right";

  function nudge(toward: "start" | "end") {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(120, Math.round(el.clientWidth * 0.7));
    const forward = toward === "end";
    const sign = lang === "ar" ? (forward ? -1 : 1) : forward ? 1 : -1;
    el.scrollBy({ left: sign * step, behavior: "smooth" });
  }

  return (
    <nav
      aria-label={lang === "ar" ? "التنقل الرئيسي" : "Shop navigation"}
      className="no-print md:sticky md:top-0 z-20 bg-[#FBF8F4]/95 backdrop-blur border-b border-[#EAE4DC]"
    >
      <div className="max-w-[1080px] mx-auto px-3 py-2 md:py-0 md:px-8 flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-3">
        <div className="relative min-w-0 flex-1">
          <div
            ref={scrollerRef}
            onScroll={syncMore}
            className="flex flex-wrap items-center gap-1 md:flex-nowrap md:gap-0.5 md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {SECTIONS.map((section) => {
              const current = pendingHref ?? pathname;
              const active =
                current === section.href ||
                (section.href === "/app/members" &&
                  current.startsWith("/app/members"));
              return (
                <Link
                  key={section.href}
                  href={section.href}
                  onClick={() => {
                    if (pathname !== section.href) setPendingHref(section.href);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={`min-h-[44px] px-2.5 rounded-[10px] inline-flex items-center whitespace-nowrap text-[12.5px] font-medium transition-colors md:h-[46px] md:px-2.5 md:rounded-none md:bg-transparent md:text-[13px] md:border-b-2 md:-mb-px ${
                    active
                      ? "bg-[#F3EFEA] text-[#1C1917] font-semibold md:font-medium md:border-[#A8532A]"
                      : "text-[#57534E] hover:text-[#1C1917] md:border-transparent"
                  }`}
                >
                  {lang === "ar" ? section.ar : section.en}
                </Link>
              );
            })}
          </div>
          {more.start && (
            <div
              aria-hidden="true"
              className="hidden md:block pointer-events-none absolute inset-y-0 w-8"
              style={{
                insetInlineStart: 0,
                background: `linear-gradient(${fade}, #FBF8F4, rgba(251,248,244,0))`,
              }}
            />
          )}
          {more.end && (
            <>
              <div
                aria-hidden="true"
                className="hidden md:block pointer-events-none absolute inset-y-0 w-12"
                style={{
                  insetInlineEnd: 0,
                  background: `linear-gradient(${fade === "to right" ? "to left" : "to right"}, #FBF8F4, rgba(251,248,244,0))`,
                }}
              />
              <button
                type="button"
                onClick={() => nudge("end")}
                aria-label={lang === "ar" ? "باقي التابات" : "More tabs"}
                className="hidden md:flex absolute top-1/2 -translate-y-1/2 w-7 h-7 rounded-full border border-[#EAE4DC] bg-white text-[#1C1917] shadow-sm items-center justify-center"
                style={{ insetInlineEnd: 4 }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={lang === "ar" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
                </svg>
              </button>
            </>
          )}
          {more.start && (
            <button
              type="button"
              onClick={() => nudge("start")}
              aria-label={lang === "ar" ? "أول التابات" : "First tabs"}
              className="hidden md:flex absolute top-1/2 -translate-y-1/2 w-7 h-7 rounded-full border border-[#EAE4DC] bg-white text-[#1C1917] shadow-sm items-center justify-center"
              style={{ insetInlineStart: 4 }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={lang === "ar" ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
              </svg>
            </button>
          )}
        </div>

        <div className="flex justify-end shrink-0 pt-1.5 border-t border-[#EAE4DC]/70 md:pt-0 md:border-t-0 md:ps-3 md:border-s md:border-[#EAE4DC]">
          <LogoutButton compact />
        </div>
      </div>
    </nav>
  );
}
