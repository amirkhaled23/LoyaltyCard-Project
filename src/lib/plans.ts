export interface PlanSpec {
  id: "trial" | "monthly" | "yearly";
  nameAr: string;
  nameEn: string;
  badgeAr: string | null;
  badgeEn: string | null;
  descAr: string;
  descEn: string;
  priceEgp: number;
  priceLabelAr: string;
  priceLabelEn: string;
  featuresAr: string[];
  featuresEn: string[];
  ctaAr: string;
  ctaEn: string;
  highlight: boolean;
}

export const TRIAL_DAYS = 14;

export const PLANS: PlanSpec[] = [
  {
    id: "trial",
    nameAr: "التجربة المجانية",
    nameEn: "Free Trial",
    badgeAr: "تجربة 14 يوم مجانًا، من غير كارت",
    badgeEn: "14-day free trial, no card required",
    descAr: "ابدأ في دقيقتين وجرب كل مميزات ستامب في محلك.",
    descEn: "Start in 2 minutes and try every Stamp feature in your shop.",
    priceEgp: 0,
    priceLabelAr: "0 ج.م لمدة 14 يوم، ثم 399 ج.م / شهريًا",
    priceLabelEn: "0 EGP for 14 days, then 399 EGP / mo",
    featuresAr: [
      "أعضاء غير محدودين خلال التجربة",
      "كارت ويب دلوقتي — Apple Wallet قريبًا",
      "حساب موظف بـ PIN",
      "ستاند QR للطباعة A5",
    ],
    featuresEn: [
      "Unlimited members during trial",
      "Web card now — Apple Wallet coming",
      "Staff PIN access",
      "Printable A5 QR stand",
    ],
    ctaAr: "ابدأ 14 يوم مجانًا",
    ctaEn: "Start 14-day free trial",
    highlight: true,
  },
  {
    id: "monthly",
    nameAr: "الباقة الشهرية",
    nameEn: "Monthly",
    badgeAr: null,
    badgeEn: null,
    descAr: "كل اللي محتاجه لمحل شغال يوميًا وعايز يزوّد الزيارات.",
    descEn: "Everything you need for a busy shop focused on repeat visits.",
    priceEgp: 399,
    priceLabelAr: "399 ج.م / شهريًا",
    priceLabelEn: "399 EGP / month",
    featuresAr: [
      "أعضاء غير محدودين",
      "ألوان ولوجو محلك",
      "رسائل واتساب للغايبين",
      "تقرير الأرقام الأسبوعي",
    ],
    featuresEn: [
      "Unlimited members",
      "Custom shop colors & logo",
      "WhatsApp member messaging",
      "Weekly owner numbers",
    ],
    ctaAr: "اشترك شهريًا",
    ctaEn: "Subscribe monthly",
    highlight: false,
  },
  {
    id: "yearly",
    nameAr: "الباقة السنوية",
    nameEn: "Yearly",
    badgeAr: "وفّر شهرين مجانًا",
    badgeEn: "Save 2 months free",
    descAr: "أفضل قيمة للمحلات المستمرة — ادفع سنة ووفّر 798 ج.م.",
    descEn: "Best value for established shops — pay yearly and save 798 EGP.",
    priceEgp: 3990,
    priceLabelAr: "3990 ج.م / سنويًا",
    priceLabelEn: "3990 EGP / year",
    featuresAr: [
      "كل مميزات الباقة الشهرية",
      "أولوية في الدعم الفني",
      "تجهيز الكارت والستاند معاك",
      "تحديثات مستمرة مجانًا",
    ],
    featuresEn: [
      "Everything in Monthly",
      "Priority support",
      "Assisted card & stand setup",
      "All future updates included",
    ],
    ctaAr: "اشترك سنويًا",
    ctaEn: "Subscribe yearly",
    highlight: false,
  },
];
