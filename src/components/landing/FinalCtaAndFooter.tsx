"use client";

import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { ThemeToggle } from "@/lib/theme";
import { SealMark } from "@/components/SealMark";
import { BidiText } from "@/components/BidiText";
import { SUPPORT_EMAIL, SUPPORT_WA_DIGITS, landingCopy } from "./copy";

export function FinalCtaSection() {
  const { lang } = useLanguage();
  const t = landingCopy[lang].finalCta;
  const waHref = `https://wa.me/${SUPPORT_WA_DIGITS}?text=${encodeURIComponent(
    t.waText
  )}`;

  return (
    <section
      id="close-cta"
      className="py-16 md:py-22 bg-[#24211F] text-white"
    >
      <div className="max-w-3xl mx-auto px-5 md:px-8 text-center space-y-5">
        <h2 className="font-display text-[32px] sm:text-[42px] font-bold tracking-[-0.025em] leading-[1.1] text-white">
          {t.title}
        </h2>
        <p className="text-[16px] md:text-[18px] text-white/75 leading-[1.6]">
          {t.desc}
        </p>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/login?mode=signup"
            className="w-full sm:w-auto inline-flex items-center justify-center h-[52px] px-8 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15.5px] font-semibold shadow-[0_6px_20px_rgba(168,83,42,0.35)] transition-colors"
          >
            {t.primary}
          </Link>
          <a
            href="#product"
            className="w-full sm:w-auto inline-flex items-center justify-center h-[52px] px-7 rounded-[12px] border border-white/25 bg-white/8 hover:bg-white/14 text-white text-[15px] font-semibold transition-colors"
          >
            {t.secondary}
          </a>
        </div>

        <p className="pt-2 text-[13.5px] text-white/70">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-white transition-colors"
          >
            {t.waHelp}
          </a>
        </p>
      </div>
    </section>
  );
}

export function LandingFooter() {
  const { lang } = useLanguage();
  const t = landingCopy[lang].footer;
  const waHref = `https://wa.me/${SUPPORT_WA_DIGITS}`;

  return (
    <footer className="bg-white border-t border-[#E7DFD6] px-5 md:px-8 pt-12 pb-28 md:pb-12">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8">
          {/* Brand Column */}
          <div className="col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <SealMark className="w-9 h-9 rounded-[10px] border border-[#E7DFD6]" />
              <span className="font-display text-[20px] font-bold text-[#24211F]">
                {landingCopy[lang].brand}
              </span>
            </Link>
            <p className="mt-3 text-[14px] text-[#5C554E] leading-[1.6] max-w-[26ch]">
              {t.tagline}
            </p>
            <div className="mt-4 flex flex-col gap-1 text-[13.5px]">
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-[#5C554E] hover:text-[#24211F] transition-colors w-fit"
              >
                <bdi dir="ltr">{SUPPORT_EMAIL}</bdi>
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#5C554E] hover:text-[#24211F] transition-colors w-fit"
              >
                {t.whatsapp}
              </a>
            </div>
          </div>

          {/* Product */}
          <div>
            <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#24211F] mb-3">
              {t.cols.product}
            </p>
            <ul className="space-y-2 text-[14px]">
              <li>
                <a href="#how-it-works" className="text-[#5C554E] hover:text-[#24211F] transition-colors">
                  {t.links.howItWorks}
                </a>
              </li>
              <li>
                <a href="#product" className="text-[#5C554E] hover:text-[#24211F] transition-colors">
                  {t.links.product}
                </a>
              </li>
              <li>
                <a href="#features" className="text-[#5C554E] hover:text-[#24211F] transition-colors">
                  {t.links.features}
                </a>
              </li>
              <li>
                <Link href="/pricing" className="text-[#5C554E] hover:text-[#24211F] transition-colors">
                  {t.links.pricing}
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#24211F] mb-3">
              {t.cols.company}
            </p>
            <ul className="space-y-2 text-[14px]">
              <li>
                <Link href="/compare" className="text-[#5C554E] hover:text-[#24211F] transition-colors">
                  <BidiText text={t.links.compare} lang={lang} />
                </Link>
              </li>
              <li>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="text-[#5C554E] hover:text-[#24211F] transition-colors"
                >
                  {t.links.contact}
                </a>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#24211F] mb-3">
              {t.cols.resources}
            </p>
            <ul className="space-y-2 text-[14px]">
              <li>
                <Link href="/faq" className="text-[#5C554E] hover:text-[#24211F] transition-colors">
                  {t.links.faq}
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-[#5C554E] hover:text-[#24211F] transition-colors">
                  {t.links.signIn}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#24211F] mb-3">
              {t.cols.legal}
            </p>
            <ul className="space-y-2 text-[14px]">
              <li>
                <Link href="/privacy" className="text-[#5C554E] hover:text-[#24211F] transition-colors">
                  {t.links.privacy}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-[#5C554E] hover:text-[#24211F] transition-colors">
                  {t.links.terms}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E7DFD6] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-[13px] text-[#5C554E]">
            © {new Date().getFullYear()} {landingCopy[lang].brand}. {t.rights}
          </p>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}
