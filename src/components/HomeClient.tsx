"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { LandingHero } from "@/components/LandingHero";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { HowItWorksSection } from "@/components/landing/HowItWorksAndDemo";
import { ProductShowcase } from "@/components/landing/ProductShowcase";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { IndustriesSection } from "@/components/landing/IndustriesSection";
import { FaqSection, PricingSection } from "@/components/landing/PricingAndFaq";
import {
  FinalCtaSection,
  LandingFooter,
} from "@/components/landing/FinalCtaAndFooter";
import { landingCopy } from "@/components/landing/copy";

export function HomeClient({
  googleWalletActive = true,
  appleWalletActive = false,
}: {
  googleWalletActive?: boolean;
  appleWalletActive?: boolean;
}) {
  const { lang } = useLanguage();
  const t = landingCopy[lang];
  const landingRef = useRef<HTMLDivElement | null>(null);
  const [ctaOffscreen, setCtaOffscreen] = useState(false);

  useEffect(() => {
    document.title =
      lang === "ar"
        ? "سيل — حوّل كل زيارة لسبب يخلي عميلك يرجع"
        : "Seal — Turn Every Visit Into a Reason to Come Back";
  }, [lang]);

  // Lightweight scroll reveal: IntersectionObserver + CSS transitions.
  useEffect(() => {
    const root = landingRef.current;
    if (!root) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      return;
    }

    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (targets.length === 0) return;

    const vh = window.innerHeight || 800;
    const toObserve: HTMLElement[] = [];

    for (const el of targets) {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.95 && rect.bottom > 0) {
        el.classList.add("is-revealed", "is-revealed-instant");
      } else {
        toObserve.push(el);
      }
    }

    root.classList.add("reveal-ready");
    if (toObserve.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.95) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1 }
    );

    for (const el of toObserve) observer.observe(el);

    let scrollRaf = 0;
    const revealPassed = () => {
      scrollRaf = 0;
      const limit = (window.innerHeight || 800) * 0.95;
      for (const el of toObserve) {
        if (el.classList.contains("is-revealed")) continue;
        if (el.getBoundingClientRect().top < limit) {
          el.classList.add("is-revealed");
          observer.unobserve(el);
        }
      }
    };
    const onScrollReveal = () => {
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(revealPassed);
    };
    window.addEventListener("scroll", onScrollReveal, { passive: true });

    // Hard 600ms safety fallback so no section can stay hidden on load, reload,
    // or language switch even if IntersectionObserver never fires. Only sets
    // opacity/transform on [data-reveal] blocks; never disables animations.
    const fallbackTimer = window.setTimeout(() => {
      for (const el of targets) {
        if (el.classList.contains("seal-notif")) continue;
        el.classList.add("is-revealed");
        el.style.opacity = "1";
      }
      observer.disconnect();
    }, 600);

    return () => {
      window.clearTimeout(fallbackTimer);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      window.removeEventListener("scroll", onScrollReveal);
      observer.disconnect();
    };
  }, [lang]);

  // Show sticky mobile bottom CTA once hero CTAs scroll away and before Final CTA.
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const heroEl = document.getElementById("hero-cta");
      const closeEl = document.getElementById("close-cta");
      if (!heroEl) return;
      const heroPast = heroEl.getBoundingClientRect().bottom < 64;
      const closeVisible = closeEl
        ? closeEl.getBoundingClientRect().top < window.innerHeight &&
          closeEl.getBoundingClientRect().bottom > 0
        : false;
      const nextShow = heroPast && !closeVisible;
      setCtaOffscreen((prev) => (prev === nextShow ? prev : nextShow));
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      ref={landingRef}
      className="landing-reveal-root min-h-dvh flex flex-col bg-[#F7F3EF] text-[#24211F]"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:px-4 focus:py-3 focus:rounded-[12px] focus:bg-[#24211F] focus:text-white focus:text-[14px] focus:font-semibold"
      >
        {t.skipToContent}
      </a>

      <LandingNavbar />

      <main id="main-content" className="flex-1">
        {/* 1 — Hero (Apple Wallet default) */}
        <LandingHero />

        {/* 2 — How It Works (3 visual steps) */}
        <div className="cv-auto">
          <HowItWorksSection />
        </div>

        {/* 3 — Product Preview + Live Demo QR */}
        <div className="cv-auto">
          <ProductShowcase />
        </div>

        {/* 4 — Key Features */}
        <div className="cv-auto">
          <FeaturesSection
            googleWalletActive={googleWalletActive}
            appleWalletActive={appleWalletActive}
          />
        </div>

        {/* 5 — Industries */}
        <div className="cv-auto">
          <IndustriesSection />
        </div>

        {/* 6 — Pricing */}
        <div className="cv-auto">
          <PricingSection />
        </div>

        {/* 7 — FAQ + Final CTA */}
        <div className="cv-auto">
          <FaqSection />
        </div>
        <div className="cv-auto">
          <FinalCtaSection />
        </div>
      </main>

      {/* Sticky mobile CTA bar */}
      {ctaOffscreen && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E7DFD6] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center gap-2.5 shadow-[0_-6px_20px_rgba(36,33,31,0.06)]">
          <a
            href="#product"
            className="inline-flex flex-1 items-center justify-center h-11 rounded-[10px] bg-white border border-[#E7DFD6] text-[#24211F] text-[13.5px] font-semibold"
          >
            {lang === "ar" ? "شوف المنتج" : "See Product"}
          </a>
          <Link
            href="/login?mode=signup"
            className="inline-flex flex-[1.3] items-center justify-center h-11 rounded-[10px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13.5px] font-semibold shadow-[0_4px_12px_rgba(168,83,42,0.22)]"
          >
            {t.nav.startTrial}
          </Link>
        </div>
      )}

      <LandingFooter />
    </div>
  );
}
