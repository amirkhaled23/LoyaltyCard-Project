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

  // Staggered scroll reveal: IntersectionObserver + viewport-only scroll sweep
  // so blocks animate in one by one without ever getting stuck invisible.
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

    const doneTimers: number[] = [];
    const markRevealed = (el: HTMLElement, instant = false) => {
      if (el.classList.contains("is-revealed") || el.classList.contains("seal-notif")) {
        return;
      }
      el.classList.add("is-revealed");
      if (instant) {
        el.classList.add("is-revealed-instant", "reveal-done");
        return;
      }
      const timer = window.setTimeout(() => {
        el.classList.add("reveal-done");
      }, 950);
      doneTimers.push(timer);
    };

    const vh = window.innerHeight || 800;
    const toObserve: HTMLElement[] = [];

    for (const el of targets) {
      if (el.classList.contains("is-revealed")) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        markRevealed(el, true);
      } else {
        toObserve.push(el);
      }
    }

    root.classList.add("reveal-ready");
    if (toObserve.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting || entry.boundingClientRect.top < (window.innerHeight || 800) * 0.96) {
            markRevealed(el);
            observer.unobserve(el);
          }
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px -32px 0px" }
    );

    for (const el of toObserve) observer.observe(el);

    const revealVisible = (factor = 0.96) => {
      const limit = (window.innerHeight || 800) * factor;
      for (const el of toObserve) {
        if (el.classList.contains("is-revealed")) continue;
        if (el.getBoundingClientRect().top < limit) {
          markRevealed(el);
          observer.unobserve(el);
        }
      }
    };

    let scrollRaf = 0;
    let settleTimer = 0;
    const onScrollReveal = () => {
      if (!scrollRaf) {
        scrollRaf = window.requestAnimationFrame(() => {
          scrollRaf = 0;
          revealVisible(0.96);
        });
      }
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => revealVisible(1.05), 250);
    };

    window.addEventListener("scroll", onScrollReveal, { passive: true });
    window.addEventListener("resize", onScrollReveal, { passive: true });
    window.addEventListener("hashchange", onScrollReveal);

    // Viewport-only safety sweep on load so nothing on screen can stay hidden,
    // without prematurely revealing sections still below the fold.
    const loadSweepTimer = window.setTimeout(() => revealVisible(1.05), 600);

    return () => {
      window.clearTimeout(loadSweepTimer);
      if (settleTimer) window.clearTimeout(settleTimer);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      for (const timer of doneTimers) window.clearTimeout(timer);
      window.removeEventListener("scroll", onScrollReveal);
      window.removeEventListener("resize", onScrollReveal);
      window.removeEventListener("hashchange", onScrollReveal);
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
        <HowItWorksSection />

        {/* 3 — Product Preview + Live Demo QR */}
        <ProductShowcase />

        {/* 4 — Key Features */}
        <FeaturesSection
          googleWalletActive={googleWalletActive}
          appleWalletActive={appleWalletActive}
        />

        {/* 5 — Industries */}
        <IndustriesSection />

        {/* 6 — Pricing */}
        <PricingSection />

        {/* 7 — FAQ + Final CTA */}
        <FaqSection />
        <FinalCtaSection />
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
