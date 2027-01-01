"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { ThemeToggle } from "@/lib/theme";
import { SealMark } from "@/components/SealMark";
import { landingCopy } from "./copy";

const SECTION_IDS = [
  "how-it-works",
  "product",
  "features",
  "industries",
  "pricing",
  "faq",
] as const;

export function LandingNavbar() {
  const { lang } = useLanguage();
  const t = landingCopy[lang];
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let raf = 0;
    const computeActive = () => {
      raf = 0;
      const offset = Math.round((window.innerHeight || 800) * 0.32);
      const scrollY = window.scrollY || 0;
      if (scrollY < 160) {
        setActiveId("");
        return;
      }
      const docHeight = document.documentElement.scrollHeight;
      let current = "";
      let bestTop = -Infinity;
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= offset && rect.bottom > 100 && rect.top > bestTop) {
          bestTop = rect.top;
          current = id;
        }
      }
      if (!current && scrollY + window.innerHeight >= docHeight - 120) {
        const faqEl = document.getElementById("faq");
        if (faqEl && faqEl.getBoundingClientRect().top < window.innerHeight) {
          current = "faq";
        }
      }
      setActiveId(current);
    };
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(computeActive);
    };
    computeActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const navLinks = [
    { id: "how-it-works", href: "#how-it-works", label: t.nav.howItWorks },
    { id: "product", href: "#product", label: t.nav.product },
    { id: "features", href: "#features", label: t.nav.features },
    { id: "industries", href: "#industries", label: t.nav.industries },
    { id: "pricing", href: "#pricing", label: t.nav.pricing },
    { id: "faq", href: "#faq", label: t.nav.faq },
  ];

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-200 ${
        scrolled
          ? "bg-[#F7F3EF]/95 backdrop-blur-md border-b border-[#E7DFD6] shadow-[0_1px_12px_rgba(36,33,31,0.05)]"
          : "bg-[#F7F3EF] border-b border-transparent"
      }`}
    >
      <div className="max-w-[1152px] mx-auto px-5 md:px-8 h-[72px] flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 shrink-0 min-h-[44px]"
          onClick={() => setMobileOpen(false)}
        >
          <SealMark className="w-9 h-9 rounded-[12px] border border-[#E7DFD6]" priority />
          <span className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#24211F]">
            {t.brand}
          </span>
        </Link>

        {/* Desktop Links */}
        <nav
          aria-label={lang === "ar" ? "التنقل الرئيسي" : "Main navigation"}
          className="hidden lg:flex items-center gap-0.5"
        >
          {navLinks.map((link) => {
            const active = activeId === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                className={`px-3 py-2 rounded-[12px] text-[14px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "text-[#A8532A] bg-[#A8532A]/8"
                    : "text-[#5C554E] hover:text-[#24211F] hover:bg-white/70"
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <ThemeToggle />
          <LanguageToggle />
          <Link
            href="/login"
            className="h-12 px-4 inline-flex items-center text-[15px] font-semibold text-[#5C554E] hover:text-[#24211F] transition-colors whitespace-nowrap"
          >
            {t.nav.signIn}
          </Link>
          <Link
            href="/login?mode=signup"
            className="h-12 px-6 inline-flex items-center rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold transition-colors whitespace-nowrap shadow-[0_2px_10px_rgba(168,83,42,0.22)]"
          >
            {t.nav.startTrial}
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex lg:hidden items-center gap-1.5">
          <ThemeToggle />
          <LanguageToggle />
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="landing-mobile-menu"
            aria-label={mobileOpen ? t.nav.menuClose : t.nav.menuOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="w-11 h-11 rounded-[12px] border border-[#E7DFD6] bg-white inline-flex items-center justify-center text-[#24211F] cursor-pointer"
          >
            {mobileOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div
          id="landing-mobile-menu"
          className="lg:hidden border-t border-[#E7DFD6] bg-white px-5 py-4 shadow-[0_16px_32px_rgba(36,33,31,0.08)]"
        >
          <nav className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <a
                key={link.id}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`min-h-[44px] px-3 rounded-[10px] flex items-center text-[15px] font-medium transition-colors ${
                  activeId === link.id
                    ? "bg-[#A8532A]/10 text-[#A8532A]"
                    : "text-[#24211F] hover:bg-[#F7F3EF]"
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 pt-4 border-t border-[#E7DFD6] flex flex-col gap-2">
            <Link
              href="/login?mode=signup"
              onClick={() => setMobileOpen(false)}
              className="h-12 w-full inline-flex items-center justify-center rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold transition-colors"
            >
              {t.nav.startTrial}
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="h-12 w-full inline-flex items-center justify-center rounded-[12px] border border-[#E7DFD6] bg-[#F7F3EF] text-[#24211F] text-[15px] font-medium"
            >
              {t.nav.signIn}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
