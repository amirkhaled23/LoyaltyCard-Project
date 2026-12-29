"use client";

import { useState } from "react";
import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { PLANS } from "@/lib/plans";
import type { InvoiceRecord } from "@/lib/billing";

interface PayClientProps {
  shopName: string;
  /** The plan carried from pricing and signup, when there was one. */
  initialPlan?: "monthly" | "yearly";
  paymentConfig: {
    whatsapp: string | null;
    instapay: string | null;
    vodafoneCash: string | null;
  };
  /** True when Paymob's keys are set: card is the headline, transfer is backup. */
  cardEnabled: boolean;
  /** The transfer rail only shows when it is switched on, or when card is off. */
  manualRail: boolean;
}

const copy = {
  en: {
    backDashboard: "← Dashboard",
    continueDashboard: "Continue to the dashboard",
    billingLink: "Billing history",
    title: "Activate or renew subscription",
    choosePlan: "Choose plan",
    paymentMethod: "Payment method",
    instapay: "InstaPay",
    vodafoneCash: "Vodafone Cash",
    invoiceLabel: "Invoice number",
    amountDue: "Amount due",
    planLabel: "Plan",
    periodLabel: "Billing period",
    statusLabel: "Status",
    statusMap: {
      draft: "Draft",
      sent: "Awaiting payment",
      paid: "Paid",
      void: "Cancelled",
    },
    egp: "EGP",
    instructionsTitle: "Transfer instructions",
    instapayLine: (handle: string) => `Transfer to InstaPay: ${handle}`,
    vodafoneLine: (num: string) => `Transfer to Vodafone Cash: ${num}`,
    notConfiguredInstapay:
      "InstaPay handle is not configured on the server yet (INSTAPAY_HANDLE).",
    notConfiguredVodafone:
      "Vodafone Cash number is not configured on the server yet (VODAFONE_CASH_NUMBER).",
    noteSameDay:
      "After transferring, send the transfer screenshot on WhatsApp with your invoice number. Your subscription will be activated the same day.",
    sendWhatsapp: "Send transfer screenshot on WhatsApp",
    whatsappMissing:
      "Payment WhatsApp number is not configured yet (set PAYMENT_WHATSAPP in server environment variables).",
    copyRef: "Copy",
    copied: "Copied ✓",
    updating: "Updating invoice...",
    errorCreate: "Could not load invoice right now. Please try again.",
    historyTitle: "Previous invoices",
    noHistory: "No invoices yet.",
    noCardNotice:
      "Manual transfer only — no credit card required and no automatic charges.",
    cardNotice: "Secure card checkout via Paymob · Instant activation",
    stepAccount: "Account",
    stepShop: "Your shop",
    stepPayment: "Payment",
  },
  ar: {
    backDashboard: "← لوحة التحكم",
    continueDashboard: "كمّل للوحة التحكم",
    billingLink: "سجل الفواتير",
    title: "تفعيل أو تجديد الاشتراك",
    choosePlan: "اختر الباقة",
    paymentMethod: "طريقة الدفع",
    instapay: "InstaPay",
    vodafoneCash: "فودافون كاش",
    invoiceLabel: "رقم الفاتورة",
    amountDue: "المبلغ المطلوب",
    planLabel: "الباقة",
    periodLabel: "الفترة",
    statusLabel: "الحالة",
    statusMap: {
      draft: "مسودة",
      sent: "في انتظار الدفع",
      paid: "مدفوعة",
      void: "ملغية",
    },
    egp: "ج.م",
    instructionsTitle: "بيانات التحويل",
    instapayLine: (handle: string) => `حوّل على حساب InstaPay: ${handle}`,
    vodafoneLine: (num: string) => `حوّل على رقم فودافون كاش: ${num}`,
    notConfiguredInstapay:
      "حساب InstaPay غير مُعد بعد في متغيرات الخادم (INSTAPAY_HANDLE).",
    notConfiguredVodafone:
      "رقم فودافون كاش غير مُعد بعد في متغيرات الخادم (VODAFONE_CASH_NUMBER).",
    noteSameDay:
      "بعد التحويل، ابعت صورة التحويل على واتساب مع رقم الفاتورة، وهيتفعّل اشتراكك في نفس اليوم.",
    sendWhatsapp: "ابعت صورة التحويل على واتساب",
    whatsappMissing:
      "رقم واتساب الدفع غير مُعد بعد (أضف PAYMENT_WHATSAPP في إعدادات الخادم).",
    copyRef: "نسخ",
    copied: "تم النسخ ✓",
    updating: "جاري تحديث الفاتورة...",
    errorCreate: "تعذّر تجهيز الفاتورة حاليًا، جرّب تاني.",
    historyTitle: "الفواتير السابقة",
    noHistory: "لسه مفيش فواتير.",
    noCardNotice: "دفع يدوي فقط — مفيش كارت بنكي ومفيش خصم تلقائي.",
    cardNotice: "دفع آمن بالكارت عن طريق Paymob · تفعيل فوري",
    stepAccount: "الحساب",
    stepShop: "محلك",
    stepPayment: "الدفع",
  },
} as const;

export function PayClient({
  shopName,
  initialPlan,
  paymentConfig,
  cardEnabled,
  manualRail,
}: PayClientProps) {
  const { lang } = useLanguage();
  const t = copy[lang];
  // Card first. The transfer rail is hidden unless it is switched on, and it
  // comes back automatically when card payment is not configured at all, so
  // there is always a way to pay.
  const showManual = manualRail || !cardEnabled;

  const paidPlans = PLANS.filter((p) => p.id === "monthly" || p.id === "yearly");
  const defaultPlanId: "monthly" | "yearly" = initialPlan ?? "monthly";
  const defaultMethod: "instapay" | "vodafone_cash" = "instapay";

  const [planId, setPlanId] = useState<"monthly" | "yearly">(defaultPlanId);
  const [cardBusy, setCardBusy] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);

  // The card rail: one intention, then the Unified Checkout. The invoice is
  // marked paid by Paymob's callback, never by this page.
  async function payByCard() {
    setCardBusy(true);
    setCardError(null);
    try {
      const res = await fetch("/api/owner/paymob/intention", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        checkout_url?: string;
        error?: string;
      };
      if (!res.ok || !data.checkout_url) {
        setCardError(
          showManual
            ? lang === "ar"
              ? "الدفع بالكارت مش متاح دلوقتي، جرّب التحويل تحت."
              : "Card payment is not available right now, use the transfer below."
            : lang === "ar"
            ? "الدفع بالكارت مش متاح دلوقتي، جرّب تاني بعد شوية."
            : "Card payment is not available right now. Please try again shortly."
        );
        return;
      }
      window.location.href = data.checkout_url;
    } catch {
      setCardError(
        showManual
          ? lang === "ar"
            ? "الدفع بالكارت مش متاح دلوقتي، جرّب التحويل تحت."
            : "Card payment is not available right now, use the transfer below."
          : lang === "ar"
          ? "الدفع بالكارت مش متاح دلوقتي، جرّب تاني بعد شوية."
          : "Card payment is not available right now. Please try again shortly."
      );
    } finally {
      setCardBusy(false);
    }
  }
  // The transfer reference the owner types after paying. It goes on the invoice
  // so the person confirming the payment can match it to the transfer.
  const [reference, setReference] = useState("");
  const [refSaved, setRefSaved] = useState(false);
  const [refError, setRefError] = useState<string | null>(null);
  const [refBusy, setRefBusy] = useState(false);

  async function saveReference() {
    if (!invoice || reference.trim().length < 3) {
      setRefError(lang === "ar" ? "اكتب رقم العملية" : "Type the transfer reference");
      return;
    }
    setRefBusy(true);
    setRefError(null);
    try {
      const res = await fetch("/api/owner/invoices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: invoice.id, reference: reference.trim() }),
      });
      if (!res.ok) {
        setRefError(lang === "ar" ? "ما اتسجلش، جرب تاني" : "Could not save, try again");
        return;
      }
      setRefSaved(true);
    } catch {
      setRefError(lang === "ar" ? "ما اتسجلش، جرب تاني" : "Could not save, try again");
    } finally {
      setRefBusy(false);
    }
  }
  const [method, setMethod] = useState<"instapay" | "vodafone_cash">(defaultMethod);
  const [invoice, setInvoice] = useState<InvoiceRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  /**
   * The transfer rail is the only thing that needs an invoice before money
   * moves: it needs a number to quote. Choosing a plan or a method is just a
   * choice on screen until then, so opening this page leaves nothing behind in
   * the shop's invoice list.
   */
  async function startTransfer() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/owner/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, method }),
      });
      const data = (await res.json()) as { invoice?: InvoiceRecord };
      if (!res.ok || !data.invoice) {
        setError(t.errorCreate);
        return;
      }
      setInvoice(data.invoice);
      setReference(data.invoice.reference ?? "");
    } catch {
      setError(t.errorCreate);
    } finally {
      setLoading(false);
    }
  }

  const activePlan = paidPlans.find((p) => p.id === planId) ?? paidPlans[0];
  const invoiceRef = invoice?.reference || invoice?.id.slice(0, 8).toUpperCase() || "—";
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const waMessage = `أهلاً، عايز أفعّل اشتراك سيل لمحل ${shopName} — فاتورة رقم ${invoiceRef} — باقة ${activePlan.nameAr} — المبلغ ${invoice?.amount_egp ?? activePlan.priceEgp} ج.م`;
  const waHref = paymentConfig.whatsapp
    ? `https://wa.me/${paymentConfig.whatsapp}?text=${encodeURIComponent(waMessage)}`
    : null;

  return (
    <div className="min-h-dvh bg-[#FBF8F4] text-[#1C1917]">
      <header className="max-w-3xl mx-auto px-5 h-16 flex items-center justify-between border-b border-[#EAE4DC]">
        <div className="flex items-center gap-4">
          <Link href="/app" className="text-[14px] font-medium text-[#57534E] hover:text-[#1C1917]">
            {t.backDashboard}
          </Link>
          <Link href="/app/billing" className="text-[14px] font-medium text-[#A8532A] hover:underline">
            {t.billingLink}
          </Link>
        </div>
        <LanguageToggle />
      </header>

      <main className="max-w-xl mx-auto px-5 py-8 space-y-6">
        <nav
          aria-label={lang === "ar" ? "خطوات الاشتراك" : "Subscription steps"}
          className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#EAE4DC] bg-white px-3.5 py-2 text-[12px] font-semibold"
        >
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 inline-flex items-center justify-center text-[11px]" aria-hidden="true">✓</span>
            {t.stepAccount}
          </span>
          <span className="text-[#EAE4DC]" aria-hidden="true">→</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 inline-flex items-center justify-center text-[11px]" aria-hidden="true">✓</span>
            {t.stepShop}
          </span>
          <span className="text-[#EAE4DC]" aria-hidden="true">→</span>
          <span className="inline-flex items-center gap-1.5 text-[#A8532A]">
            <span className="w-5 h-5 rounded-full bg-[#A8532A] text-white inline-flex items-center justify-center text-[11px] tabular-nums">3</span>
            {t.stepPayment}
          </span>
        </nav>

        <div className="bg-white rounded-[24px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-5">
          <div>
            <h1 className="font-display text-[22px] font-bold text-[#1C1917]">
              {t.title}
            </h1>
            <p className="text-[13px] text-[#57534E] mt-1">{shopName}</p>
          </div>

          {/* Plan Selector */}
          <div className="space-y-2">
            <p className="text-[13px] font-semibold text-[#1C1917]">
              {t.choosePlan}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {paidPlans.map((p) => {
                const selected = planId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setPlanId(p.id as "monthly" | "yearly");
                      setError(null);
                    }}
                    className={`p-3.5 rounded-[14px] border text-start transition-colors cursor-pointer disabled:opacity-60 ${
                      selected
                        ? "border-[#A8532A] bg-[#A8532A]/5"
                        : "border-[#EAE4DC] bg-[#FBF8F4]"
                    }`}
                  >
                    <p className="text-[14px] font-bold text-[#1C1917]">
                      {lang === "ar" ? p.nameAr : p.nameEn}
                    </p>
                    <p className="text-[13px] text-[#A8532A] font-semibold tabular-nums mt-0.5">
                      {p.priceEgp} {t.egp}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Method Selector - only when the transfer rail is on. */}
          {showManual && (
          <div className="space-y-2">
            <p className="text-[13px] font-semibold text-[#1C1917]">
              {t.paymentMethod}
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC]">
              <button
                type="button"
                disabled={loading}
                onClick={() => setMethod("instapay")}
                className={`min-h-[44px] rounded-[10px] text-[13px] font-semibold cursor-pointer ${
                  method === "instapay"
                    ? "bg-white text-[#1C1917] shadow-sm"
                    : "text-[#57534E]"
                }`}
              >
                {t.instapay}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => setMethod("vodafone_cash")}
                className={`min-h-[44px] rounded-[10px] text-[13px] font-semibold cursor-pointer ${
                  method === "vodafone_cash"
                    ? "bg-white text-[#1C1917] shadow-sm"
                    : "text-[#57534E]"
                }`}
              >
                {t.vodafoneCash}
              </button>
            </div>
          </div>
          )}

          {error && (
            <p className="text-[13px] text-[#C0362C] font-medium" role="alert">
              {error}
            </p>
          )}

          {/* Invoice Details */}
          <div className="p-4 rounded-[16px] bg-[#FBF8F4] border border-[#EAE4DC] space-y-2.5 text-[14px]">
            {invoice && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#57534E]">{t.invoiceLabel}</span>
                <div className="flex items-center gap-2">
                  <code className="font-mono font-bold text-[#1C1917]" dir="ltr">
                    {invoiceRef}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(invoiceRef);
                      setCopiedRef(true);
                      setTimeout(() => setCopiedRef(false), 1800);
                    }}
                    className="min-h-[44px] px-3 rounded-md border border-[#EAE4DC] bg-white text-[12px] font-semibold cursor-pointer"
                  >
                    {copiedRef ? t.copied : t.copyRef}
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-[#57534E]">{t.planLabel}</span>
              <span className="font-semibold text-[#1C1917]">
                {lang === "ar" ? activePlan.nameAr : activePlan.nameEn}
              </span>
            </div>

            {invoice && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#57534E]">{t.periodLabel}</span>
                <span className="font-medium text-[#1C1917] tabular-nums" dir="ltr">
                  {formatDate(invoice.period_start)} → {formatDate(invoice.period_end)}
                </span>
              </div>
            )}

            {invoice && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#57534E]">{t.statusLabel}</span>
                <span className="px-2.5 py-0.5 rounded-full text-[12px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  {t.statusMap[invoice.status]}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAE4DC]">
              <span className="font-semibold text-[#1C1917]">{t.amountDue}</span>
              <span className="font-display text-[20px] font-bold text-[#A8532A] tabular-nums">
                {invoice?.amount_egp ?? activePlan.priceEgp} {t.egp}
              </span>
            </div>

            {showManual && invoice && invoice.status !== "paid" && (
              <div className="pt-3 border-t border-[#EAE4DC] space-y-2">
                <label
                  htmlFor="transfer-reference"
                  className="block text-[13px] font-semibold text-[#1C1917]"
                >
                  {lang === "ar" ? "بعد ما تحوّل، اكتب رقم العملية" : "After you transfer, type the reference"}
                </label>
                <div className="flex gap-2">
                  <input
                    id="transfer-reference"
                    type="text"
                    value={reference}
                    onChange={(e) => {
                      setReference(e.target.value);
                      setRefSaved(false);
                    }}
                    placeholder={lang === "ar" ? "مثال: 784512" : "e.g. 784512"}
                    className="flex-1 min-w-0 min-h-[44px] px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[14px]"
                  />
                  <button
                    type="button"
                    disabled={refBusy}
                    onClick={() => void saveReference()}
                    className="min-h-[44px] px-4 rounded-[10px] bg-[#1C1917] text-white text-[13px] font-semibold disabled:opacity-60"
                  >
                    {refBusy
                      ? lang === "ar" ? "بنحفظ…" : "Saving…"
                      : lang === "ar" ? "احفظ" : "Save"}
                  </button>
                </div>
                {refSaved && (
                  <p className="text-[12.5px] font-medium text-emerald-700">
                    {lang === "ar"
                      ? "اتسجل. هنأكد التحويل ونفعّل الاشتراك."
                      : "Saved. We will confirm the transfer and activate the subscription."}
                  </p>
                )}
                {refError && (
                  <p className="text-[12.5px] font-medium text-[#C0362C]">{refError}</p>
                )}
              </div>
            )}
          </div>

          {/* Card first: it is the way most owners will pay. The transfer rail
              below stays as the backup, not the headline. */}
          {cardEnabled && (
            <div className="space-y-2">
              <button
                type="button"
                disabled={cardBusy}
                onClick={() => void payByCard()}
                className="w-full h-12 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold disabled:opacity-60"
              >
                {cardBusy
                  ? lang === "ar" ? "بنفتح الدفع…" : "Opening checkout…"
                  : lang === "ar"
                  ? "ادفع بالكارت"
                  : "Pay by card"}
              </button>
              {cardError && (
                <p className="text-[12.5px] font-medium text-[#C0362C]">{cardError}</p>
              )}
              <p className="text-center text-[12px] text-[#57534E]">
                {showManual
                  ? lang === "ar"
                    ? "أو حوّل على إنستاباي / فودافون كاش تحت."
                    : "Or transfer with InstaPay / Vodafone Cash below."
                  : lang === "ar"
                  ? "لو الكارت ما مشيش، جرّب تاني بعد شوية — مش هيتخصم منك مرتين. ومحلك شغّال عادي لحد آخر يوم في التجربة."
                  : "If the card does not go through, try again in a moment — you will not be charged twice. Your shop keeps working until the trial ends."}
              </p>
            </div>
          )}

          {/* Transfer Instructions - the backup rail. An invoice only exists
              once the owner chooses to transfer, so the number to quote is
              created here, not on page load. */}
          {showManual && !invoice && (
            <button
              type="button"
              disabled={loading}
              onClick={() => void startTransfer()}
              className="w-full h-[48px] rounded-[14px] border border-[#EAE4DC] bg-white text-[#1C1917] text-[14px] font-semibold disabled:opacity-60"
            >
              {loading
                ? t.updating
                : lang === "ar"
                ? "الدفع بتحويل — هات بيانات التحويل"
                : "Pay by transfer — get the details"}
            </button>
          )}

          {showManual && invoice && (
          <>
          <div className="p-4 rounded-[16px] bg-white border border-[#EAE4DC] space-y-2 text-[14px]">
            <p className="font-semibold text-[#1C1917]">
              {t.instructionsTitle}
            </p>
            <p className="text-[#1C1917] font-mono text-[13px]" dir="ltr">
              {method === "instapay"
                ? paymentConfig.instapay
                  ? t.instapayLine(paymentConfig.instapay)
                  : t.notConfiguredInstapay
                : paymentConfig.vodafoneCash
                ? t.vodafoneLine(paymentConfig.vodafoneCash)
                : t.notConfiguredVodafone}
            </p>
            <p className="text-[13px] text-[#57534E] leading-relaxed">
              {t.noteSameDay}
            </p>
          </div>

          {waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-[52px] rounded-[14px] bg-[#25D366] hover:bg-[#1fb858] text-white text-[15px] font-semibold inline-flex items-center justify-center transition-colors"
            >
              {t.sendWhatsapp}
            </a>
          ) : (
            <p className="text-[13px] text-amber-800 bg-amber-50 border border-amber-200 px-3.5 py-2.5 rounded-[12px]">
              {t.whatsappMissing}
            </p>
          )}
          </>
          )}

          {/* The way onward. Paying is not the last step: the shop is. */}
          <Link
            href="/app"
            className="w-full h-[48px] rounded-[14px] border border-[#EAE4DC] bg-white text-[#1C1917] text-[14px] font-semibold inline-flex items-center justify-center hover:border-[#A8532A]/40 transition-colors"
          >
            {t.continueDashboard}
          </Link>

          <p className="text-center text-[12px] text-[#57534E]">
            {cardEnabled ? t.cardNotice : t.noCardNotice}
          </p>
        </div>

      </main>
    </div>
  );
}
