"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/lib/i18n";

/**
 * The places a shop lives in: the card itself, the roster, the numbers, the
 * messages, and the settings you set once. The two counter tools - the staff
 * screen and the printed QR - are destinations of their own rather than buttons
 * buried inside the card page.
 */
const SECTIONS = [
  { href: "/app/programs", en: "Card", ar: "الكارت" },
  { href: "/app/members", en: "Customers", ar: "العملاء" },
  { href: "/app/analytics", en: "Analytics", ar: "التحليلات" },
  { href: "/app/messages", en: "Messages", ar: "الرسائل" },
  { href: "/app/settings", en: "Settings", ar: "الإعدادات" },
  { href: "/app/staff", en: "Staff screen", ar: "شاشة الكاشير" },
  { href: "/app/qr", en: "Print QR", ar: "اطبع الكود" },
  // The subscription lives beside the tools, not buried in Settings: an owner
  // in a trial has to be able to find the way to pay.
  { href: "/app/billing", en: "Plan", ar: "الباقة" },
] as const;

export function AppNav() {
  const pathname = usePathname();
  const { lang } = useLanguage();

  return (
    <nav className="sticky top-0 z-20 bg-[#FBF8F4]/95 backdrop-blur border-b border-[#EAE4DC]">
      <div className="max-w-[980px] mx-auto px-4 md:px-8 flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {SECTIONS.map((section) => {
          const active =
            pathname === section.href ||
            (section.href === "/app/members" && pathname.startsWith("/app/members"));
          return (
            <Link
              key={section.href}
              href={section.href}
              aria-current={active ? "page" : undefined}
              className={`h-[46px] px-2.5 inline-flex items-center whitespace-nowrap text-[13px] font-medium border-b-2 -mb-px transition-colors ${
                active
                  ? "border-[#A8532A] text-[#1C1917]"
                  : "border-transparent text-[#6B665F] hover:text-[#1C1917]"
              }`}
            >
              {lang === "ar" ? section.ar : section.en}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
