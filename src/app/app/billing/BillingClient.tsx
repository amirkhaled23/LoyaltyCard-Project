"use client";

import Link from "next/link";
import { AppSubHeader } from "@/components/AppSubHeader";
import { useLanguage } from "@/lib/i18n";
import { PLANS } from "@/lib/plans";
import type { InvoiceRecord, ShopSubscriptionState } from "@/lib/billing";

interface BillingClientProps {
  shopName: string;
  subscription: ShopSubscriptionState;
  invoices: InvoiceRecord[];
  paymentNotice?: { kind: "paid" | "declined" | "unverified" } | null;
}

const copy = {
  en: {
    pageTitle: "Billing",
    currentPlan: "Current plan",
    status: "Status",
    trialDaysLeft: (days: number) => `${days} day${days === 1 ? "" : "s"} left in free trial`,
    trialEndsOn: "Trial ends",
    paidUntil: "Paid until",
    expiredTitle: "Subscription expired",
    expiredDesc:
      "New member signups are paused until your subscription is renewed. Existing customer cards continue to work normally.",
    renewBtn: "Activate / Renew subscription",
    choosePlanBtn: "Choose a plan",
    statusBadge: {
      trialing: "Free trial",
      active: "Active",
      past_due: "Past due",
      expired: "Expired",
      suspended: "Suspended",
    },
    invoicesTitle: "Invoice history",
    noInvoices: "No invoices have been generated yet.",
    colRef: "Invoice #",
    colPlan: "Plan",
    colPeriod: "Period",
    colAmount: "Amount",
    colStatus: "Status",
    egp: "EGP",
    invStatus: {
      draft: "Draft",
      sent: "Pending",
      paid: "Paid",
      void: "Cancelled",
    },
    paidBannerTitle: "Payment received — your subscription is active",
    paidBannerDesc: "Thank you for subscribing to Seal. Your shop is ready to go.",
    paidBannerCta: "Go to dashboard",
    declinedBannerTitle: "Card payment was declined",
    declinedBannerDesc:
      "No charge was made. Please check your card details or try another payment method.",
    unverifiedBannerTitle: "Checkout was not completed",
    unverifiedBannerDesc:
      "We could not verify this payment yet. If your card was charged, contact support before trying again.",
    retryPaymentCta: "Try again",
  },
  ar: {
    pageTitle: "الاشتراك والفواتير",
    currentPlan: "الباقة الحالية",
    status: "الحالة",
    trialDaysLeft: (days: number) =>
      days === 1
        ? "باقي يوم واحد في التجربة المجانية"
        : days === 2
        ? "باقي يومين في التجربة المجانية"
        : days >= 3 && days <= 10
        ? `باقي ${days} أيام في التجربة المجانية`
        : `باقي ${days} يوم في التجربة المجانية`,
    trialEndsOn: "تنتهي التجربة يوم",
    paidUntil: "مدفوع لحد يوم",
    expiredTitle: "الاشتراك انتهى",
    expiredDesc:
      "تسجيل الأعضاء الجدد متوقف مؤقتًا لحد ما تجدّد الاشتراك. كروت الزباين الحاليين لسه شغالة بشكل طبيعي.",
    renewBtn: "تفعيل / تجديد الاشتراك",
    choosePlanBtn: "اختار باقة",
    statusBadge: {
      trialing: "تجربة مجانية",
      active: "نشط",
      past_due: "متأخر",
      expired: "منتهي",
      suspended: "موقوف",
    },
    invoicesTitle: "سجل الفواتير",
    noInvoices: "لسه مفيش فواتير.",
    colRef: "رقم الفاتورة",
    colPlan: "الباقة",
    colPeriod: "الفترة",
    colAmount: "المبلغ",
    colStatus: "الحالة",
    egp: "ج.م",
    invStatus: {
      draft: "مسودة",
      sent: "في انتظار الدفع",
      paid: "مدفوعة",
      void: "ملغية",
    },
    paidBannerTitle: "تم استلام الدفع — اشتراكك اتفعّل بنجاح",
    paidBannerDesc: "شكرًا لاشتراكك في سيل. محلك جاهز وشغّال بالكامل.",
    paidBannerCta: "روح للوحة التحكم",
    declinedBannerTitle: "عملية الدفع بالكارت اترفضت",
    declinedBannerDesc:
      "ما اتخصمش منك أي مبلغ. تأكد من بيانات الكارت أو جرّب وسيلة دفع تانية.",
    unverifiedBannerTitle: "عملية الدفع ما اكتملتش",
    unverifiedBannerDesc:
      "لسه ما قدرناش نتحقق من الدفع ده. لو اتخصم مبلغ من الكارت، تواصل مع الدعم قبل ما تجرب تاني.",
    retryPaymentCta: "جرّب تاني",
  },
} as const;

export function BillingClient({
  shopName,
  subscription,
  invoices,
  paymentNotice,
}: BillingClientProps) {
  const { lang } = useLanguage();
  const t = copy[lang];

  const plan = PLANS.find((p) => p.id === subscription.planId) ?? PLANS[0];
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const badgeTone =
    subscription.status === "active"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : subscription.status === "trialing"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-red-50 text-[#C0362C] border-red-200";

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-4xl mx-auto space-y-6">
      <AppSubHeader
        titleEn="Plan & billing"
        titleAr="الباقة والفواتير"
        backHref="/app/settings?tab=security"
      />

      {paymentNotice?.kind === "paid" && (
        <div
          role="status"
          className="rounded-[18px] p-4 bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-[15px] font-bold text-emerald-900">
              {t.paidBannerTitle}
            </p>
            <p className="text-[13.5px] text-emerald-800">{t.paidBannerDesc}</p>
          </div>
          <Link
            href="/app"
            className="min-h-[44px] px-4 rounded-[12px] bg-emerald-700 hover:bg-emerald-800 text-white text-[13px] font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
          >
            {t.paidBannerCta}
          </Link>
        </div>
      )}

      {paymentNotice?.kind === "declined" && (
        <div
          role="alert"
          className="rounded-[18px] p-4 bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-[15px] font-bold text-[#C0362C]">
              {t.declinedBannerTitle}
            </p>
            <p className="text-[13.5px] text-[#1C1917]">{t.declinedBannerDesc}</p>
          </div>
          <Link
            href="/pay"
            className="min-h-[44px] px-4 rounded-[12px] bg-[#C0362C] hover:bg-[#a62d24] text-white text-[13px] font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
          >
            {t.retryPaymentCta}
          </Link>
        </div>
      )}

      {paymentNotice?.kind === "unverified" && (
        <div
          role="alert"
          className="rounded-[18px] p-4 bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-[15px] font-bold text-amber-900">
              {t.unverifiedBannerTitle}
            </p>
            <p className="text-[13.5px] text-amber-900/90">
              {t.unverifiedBannerDesc}
            </p>
          </div>
          <Link
            href="/pay"
            className="min-h-[44px] px-4 rounded-[12px] bg-amber-800 hover:bg-amber-900 text-white text-[13px] font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
          >
            {t.retryPaymentCta}
          </Link>
        </div>
      )}

      {subscription.isExpired && (
        <div className="rounded-[18px] p-4 bg-red-50 border border-red-200 space-y-1">
          <p className="text-[15px] font-bold text-[#C0362C]">
            {t.expiredTitle}
          </p>
          <p className="text-[14px] text-[#1C1917]">{t.expiredDesc}</p>
        </div>
      )}

      <section className="bg-white rounded-[22px] p-6 border border-[#EAE4DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-[20px] font-bold text-[#1C1917]">
              {lang === "ar" ? plan.nameAr : plan.nameEn}
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[12px] font-semibold border ${badgeTone}`}
            >
              {t.statusBadge[subscription.status]}
            </span>
          </div>

          <p className="text-[14px] text-[#57534E]">{shopName}</p>

          {subscription.status === "trialing" && (
            <p className="text-[14px] font-semibold text-[#A8532A]">
              {t.trialDaysLeft(subscription.trialDaysLeft)} ({t.trialEndsOn}:{" "}
              <span dir="ltr" className="tabular-nums">
                {formatDate(subscription.trialEndsAt)}
              </span>
              )
            </p>
          )}

          {subscription.status === "active" && subscription.paidUntil && (
            <p className="text-[14px] font-medium text-emerald-800">
              {t.paidUntil}:{" "}
              <span dir="ltr" className="tabular-nums font-semibold">
                {formatDate(subscription.paidUntil)}
              </span>
            </p>
          )}
        </div>

        <Link
          href="/pay"
          className="h-11 px-5 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14px] font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
        >
          {subscription.status === "trialing" ? t.choosePlanBtn : t.renewBtn}
        </Link>
      </section>

      <section className="bg-white rounded-[22px] p-5 border border-[#EAE4DC] space-y-4">
        <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
          {t.invoicesTitle}
        </h2>

        {invoices.length === 0 ? (
          <p className="text-[14px] text-[#57534E]">{t.noInvoices}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead>
                <tr className="border-b border-[#EAE4DC] text-[#57534E] text-start">
                  <th className="py-2 pe-3 font-medium text-start">{t.colRef}</th>
                  <th className="py-2 pe-3 font-medium text-start">{t.colPlan}</th>
                  <th className="py-2 pe-3 font-medium text-start">{t.colPeriod}</th>
                  <th className="py-2 pe-3 font-medium text-start">{t.colAmount}</th>
                  <th className="py-2 font-medium text-start">{t.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4DC]">
                {invoices.map((inv) => {
                  const invPlan = PLANS.find((p) => p.id === inv.plan_id);
                  const tone =
                    inv.status === "paid"
                      ? "bg-emerald-50 text-emerald-700"
                      : inv.status === "void"
                      ? "bg-stone-100 text-[#57534E]"
                      : "bg-amber-50 text-amber-800";
                  return (
                    <tr key={inv.id}>
                      <td className="py-3 pe-3 font-mono font-semibold" dir="ltr">
                        {inv.reference || inv.id.slice(0, 8)}
                      </td>
                      <td className="py-3 pe-3">
                        {invPlan
                          ? lang === "ar"
                            ? invPlan.nameAr
                            : invPlan.nameEn
                          : inv.plan_id}
                      </td>
                      <td className="py-3 pe-3 tabular-nums" dir="ltr">
                        {formatDate(inv.period_start)} → {formatDate(inv.period_end)}
                      </td>
                      <td className="py-3 pe-3 font-semibold tabular-nums">
                        {inv.amount_egp} {t.egp}
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${tone}`}
                        >
                          {t.invStatus[inv.status]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
