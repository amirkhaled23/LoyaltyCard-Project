"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { ThemeToggle } from "@/lib/theme";
import { LogoutButton } from "@/components/LogoutButton";

/**
 * Clean 5-destination owner navigation:
 * Analytics -> Customers -> Marketing -> Card & Rewards -> Shop & Settings,
 * plus a single quick-launch Staff Screen CTA on the trailing side.
 */
const SECTIONS: ReadonlyArray<{
  href: string;
  en: string;
  ar: string;
  match: readonly string[];
}> = [
  {
    href: "/app/analytics",
    en: "Analytics",
    ar: "التحليلات",
    match: ["/app/analytics"],
  },
  {
    href: "/app/members",
    en: "Customers",
    ar: "العملاء",
    match: ["/app/members"],
  },
  {
    href: "/app/messages",
    en: "Marketing",
    ar: "التسويق",
    match: ["/app/messages"],
  },
  {
    href: "/app/programs",
    en: "Card & Rewards",
    ar: "الكارت والمكافآت",
    match: ["/app/programs", "/app/wallet"],
  },
  {
    href: "/app/settings",
    en: "Shop & Settings",
    ar: "المحل والإعدادات",
    match: ["/app/settings", "/app/qr", "/app/billing"],
  },
];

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
      <div className="max-w-[1080px] mx-auto px-3 py-2 md:py-0 md:px-8 flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-4">
        <div className="relative min-w-0 flex-1">
          <div
            ref={scrollerRef}
            onScroll={syncMore}
            className="flex flex-wrap items-center gap-1 md:flex-nowrap md:gap-1 md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {SECTIONS.map((section) => {
              const current = pendingHref ?? pathname;
              const active = section.match.some(
                (prefix) => current === prefix || current.startsWith(`${prefix}/`)
              );
              return (
                <Link
                  key={section.href}
                  href={section.href}
                  onClick={() => {
                    if (pathname !== section.href) setPendingHref(section.href);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={`min-h-[42px] px-3 rounded-[10px] inline-flex items-center whitespace-nowrap text-[13px] font-medium transition-colors md:h-[50px] md:px-3 md:rounded-none md:bg-transparent md:text-[13.5px] md:border-b-2 md:-mb-px ${
                    active
                      ? "bg-[#F3EFEA] text-[#1C1917] font-semibold md:border-[#A8532A]"
                      : "text-[#57534E] hover:text-[#1C1917] md:border-transparent"
                  }`}
                >
                  {lang === "ar" ? section.ar : section.en}
                </Link>
              );
            })}
          </div>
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
          {more.end && (
            <>
              <div
                aria-hidden="true"
                className={`hidden md:block pointer-events-none absolute inset-y-0 w-10 ${
                  fade === "to right"
                    ? "bg-gradient-to-l from-[#FBF8F4] dark:from-[#12100E] to-transparent"
                    : "bg-gradient-to-r from-[#FBF8F4] dark:from-[#12100E] to-transparent"
                }`}
                style={{ insetInlineEnd: 0 }}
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
        </div>

        <div className="flex items-center justify-between md:justify-end gap-2 shrink-0 pt-1.5 border-t border-[#EAE4DC]/70 md:pt-0 md:border-t-0 md:ps-3 md:border-s md:border-[#EAE4DC]">
          <ThemeToggle compact />
          <Link
            href="/app/staff"
            className="min-h-[38px] px-3.5 rounded-full bg-[#1C1917] hover:bg-[#322C28] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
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
              aria-hidden="true"
            >
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <path d="M14 14h3v3h-3zM20 14v3M14 20h7" />
            </svg>
            {lang === "ar" ? "شاشة الكاشير" : "Staff screen"}
          </Link>
          <LogoutButton compact />
        </div>
      </div>
    </nav>
  );
}
