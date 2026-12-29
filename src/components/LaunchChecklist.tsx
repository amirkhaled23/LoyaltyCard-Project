"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n";

interface LaunchChecklistProps {
  shopSlug: string;
  hasCustomCard: boolean;
  hasWalletStyled: boolean;
  memberCount: number;
}

const copy = {
  en: {
    title: "Launch checklist",
    subtitle: (done: number, total: number) => `${done} of ${total} steps complete`,
    dismiss: "Hide",
    done: "Done",
    steps: {
      card: {
        title: "Customize your card",
        desc: "Add your shop logo, brand color, and reward.",
        cta: "Open Card",
      },
      wallet: {
        title: "Style your Wallet pass",
        desc: "Preview Apple & Google Wallet colors and banner photo.",
        cta: "Open Wallet",
      },
      qr: {
        title: "Print counter QR & open staff screen",
        desc: "Put the QR stand on the counter and share the staff link.",
        ctaQr: "Print QR",
        ctaStaff: "Staff screen",
      },
      member: {
        title: "Enroll your first customer",
        desc: "Scan your counter QR once with your phone to test the flow.",
        cta: "Open join page",
      },
    },
  },
  ar: {
    title: "خطوات الإطلاق",
    subtitle: (done: number, total: number) => `خلصت ${done} من ${total} خطوات`,
    dismiss: "إخفاء",
    done: "تم",
    steps: {
      card: {
        title: "ظبّط شكل كارتك",
        desc: "ضيف لوجو المحل ولونه واسم المكافأة.",
        cta: "افتح الكارت",
      },
      wallet: {
        title: "صمّم كارت المحفظة",
        desc: "عاين ألوان وصورة Apple وGoogle Wallet.",
        cta: "افتح المحفظة",
      },
      qr: {
        title: "اطبع كود الكاشير وافتح شاشة الموظف",
        desc: "حط الكود على الكاشير وابعت لينك الموظفين للكاشير.",
        ctaQr: "اطبع الكود",
        ctaStaff: "شاشة الموظف",
      },
      member: {
        title: "سجّل أول عميل",
        desc: "امسح كود المحل بموبايلك مرة واحدة عشان تجرب الرحلة.",
        cta: "افتح صفحة الانضمام",
      },
    },
  },
} as const;

export function LaunchChecklist({
  shopSlug,
  hasCustomCard,
  hasWalletStyled,
  memberCount,
}: LaunchChecklistProps) {
  const { lang } = useLanguage();
  const t = copy[lang];
  const storageKey = `seal_checklist_hidden_${shopSlug}`;
  const qrVisitedKey = `seal_qr_visited_${shopSlug}`;

  const [hidden, setHidden] = useState(false);
  const [qrReady, setQrReady] = useState(false);

  useEffect(() => {
    try {
      setHidden(localStorage.getItem(storageKey) === "1");
      setQrReady(localStorage.getItem(qrVisitedKey) === "1");
    } catch {
      // ignore storage errors
    }
  }, [storageKey, qrVisitedKey]);

  const items = [
    { key: "card", done: hasCustomCard },
    { key: "wallet", done: hasWalletStyled },
    { key: "qr", done: qrReady || memberCount > 0 },
    { key: "member", done: memberCount > 0 },
  ];
  const doneCount = items.filter((i) => i.done).length;

  // Auto-hide once the owner has finished every launch step.
  if (hidden || doneCount === items.length) return null;

  function dismiss() {
    setHidden(true);
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      // ignore storage errors
    }
  }

  return (
    <section
      aria-label={t.title}
      className="bg-white rounded-[16px] border border-[#EAE4DC] p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
            {t.title}
          </h2>
          <p className="text-[12.5px] text-[#57534E] tabular-nums">
            {t.subtitle(doneCount, items.length)}
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="h-11 px-3 rounded-[10px] text-[12.5px] font-medium text-[#57534E] hover:text-[#1C1917] hover:bg-[#F5F2EE] transition-colors cursor-pointer"
        >
          {t.dismiss}
        </button>
      </div>

      <div className="h-1.5 rounded-full bg-[#EFECE7] overflow-hidden" aria-hidden="true">
        <div
          className="h-full rounded-full bg-[#A8532A] transition-all duration-300"
          style={{ width: `${Math.round((doneCount / items.length) * 100)}%` }}
        />
      </div>

      <ul className="divide-y divide-[#F1ECE6]">
        <li className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <StepCheck done={hasCustomCard} />
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[#1C1917]">
                {t.steps.card.title}
              </p>
              <p className="text-[12.5px] text-[#57534E]">{t.steps.card.desc}</p>
            </div>
          </div>
          {hasCustomCard ? (
            <span className="text-[12px] font-semibold text-[#1F7A4D] shrink-0">
              {t.done}
            </span>
          ) : (
            <Link
              prefetch={false}
              href="/app/programs"
              className="h-11 px-4 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-semibold text-[#1C1917] inline-flex items-center justify-center shrink-0 hover:bg-[#EFECE7] transition-colors"
            >
              {t.steps.card.cta}
            </Link>
          )}
        </li>

        <li className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <StepCheck done={hasWalletStyled} />
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[#1C1917]">
                {t.steps.wallet.title}
              </p>
              <p className="text-[12.5px] text-[#57534E]">{t.steps.wallet.desc}</p>
            </div>
          </div>
          {hasWalletStyled ? (
            <span className="text-[12px] font-semibold text-[#1F7A4D] shrink-0">
              {t.done}
            </span>
          ) : (
            <Link
              prefetch={false}
              href="/app/wallet"
              className="h-11 px-4 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-semibold text-[#1C1917] inline-flex items-center justify-center shrink-0 hover:bg-[#EFECE7] transition-colors"
            >
              {t.steps.wallet.cta}
            </Link>
          )}
        </li>

        <li className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <StepCheck done={qrReady || memberCount > 0} />
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[#1C1917]">
                {t.steps.qr.title}
              </p>
              <p className="text-[12.5px] text-[#57534E]">{t.steps.qr.desc}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              prefetch={false}
              href="/app/qr"
              onClick={() => {
                setQrReady(true);
                try {
                  localStorage.setItem(qrVisitedKey, "1");
                } catch {
                  // ignore
                }
              }}
              className="h-11 px-3.5 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-semibold text-[#1C1917] inline-flex items-center justify-center hover:bg-[#EFECE7] transition-colors"
            >
              {t.steps.qr.ctaQr}
            </Link>
            <Link
              prefetch={false}
              href={`/s/${shopSlug}`}
              className="h-11 px-3.5 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold text-[#1C1917] inline-flex items-center justify-center hover:bg-[#FBF8F4] transition-colors"
            >
              {t.steps.qr.ctaStaff}
            </Link>
          </div>
        </li>

        <li className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <StepCheck done={memberCount > 0} />
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[#1C1917]">
                {t.steps.member.title}
              </p>
              <p className="text-[12.5px] text-[#57534E]">{t.steps.member.desc}</p>
            </div>
          </div>
          {memberCount > 0 ? (
            <span className="text-[12px] font-semibold text-[#1F7A4D] shrink-0">
              {t.done}
            </span>
          ) : (
            <a
              href={`/j/${shopSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-4 rounded-[10px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13px] font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
            >
              {t.steps.member.cta}
            </a>
          )}
        </li>
      </ul>
    </section>
  );
}

function StepCheck({ done }: { done: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 ${
        done
          ? "bg-[#1F7A4D] text-white"
          : "border-2 border-[#D6D0C8] bg-white"
      }`}
    >
      {done ? (
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ) : null}
    </span>
  );
}
