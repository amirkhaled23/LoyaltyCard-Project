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
  /** Which rows of PLAN_FEATURES this plan has. A row not named shows a cross. */
  includes: string[];
}

export const TRIAL_DAYS = 14;

/**
 * Every feature any plan can carry, in one list, so the pricing page can show
 * the same rows on every card with a tick or a cross. A plan's `includes` names
 * the rows it has; a row it does not name is shown with a cross, never left
 * out. Add a feature here first, then to the plans that have it.
 */
export interface PlanFeatureRow {
  key: string;
  labelEn: string;
  labelAr: string;
}

export const PLAN_FEATURES: PlanFeatureRow[] = [
  { key: "members", labelEn: "Unlimited members", labelAr: "أعضاء غير محدودين" },
  { key: "webcard", labelEn: "Apple Wallet, Google Wallet & web card", labelAr: "كارت Apple وGoogle Wallet والويب" },
  { key: "branding", labelEn: "Your shop's colours and logo", labelAr: "ألوان ولوجو محلك" },
  { key: "staff", labelEn: "Staff screen with a PIN", labelAr: "شاشة موظف بكود PIN" },
  { key: "qr", labelEn: "Printable A5 QR stand", labelAr: "ستاند QR للطباعة A5" },
  { key: "messages", labelEn: "WhatsApp messages to members who stopped coming", labelAr: "رسائل واتساب للعملاء اللي غابوا" },
  { key: "numbers", labelEn: "Weekly owner numbers", labelAr: "تقرير الأرقام الأسبوعي" },
  { key: "support", labelEn: "Priority support", labelAr: "أولوية في الدعم الفني" },
  { key: "setup", labelEn: "Assisted card and stand setup", labelAr: "تجهيز الكارت والستاند معاك" },
  { key: "updates", labelEn: "Every future update included", labelAr: "كل التحديثات الجديدة مجانًا" },
];

export const PLANS: PlanSpec[] = [
  {
    id: "trial",
    nameAr: "التجربة المجانية",
    nameEn: "Free Trial",
    badgeAr: "تجربة 14 يوم مجانًا، من غير كارت",
    badgeEn: "14-day free trial, no card required",
    descAr: "ابدأ في دقيقتين وجرب كل مميزات سيل في محلك.",
    descEn: "Start in 2 minutes and try every Seal feature in your shop.",
    priceEgp: 0,
    priceLabelAr: "0 ج.م لمدة 14 يوم، ثم 399 ج.م / شهريًا",
    priceLabelEn: "0 EGP for 14 days, then 399 EGP / mo",
    featuresAr: [
      "أعضاء غير محدودين خلال التجربة",
      "كارت Apple وGoogle Wallet والويب",
      "حساب موظف بـ PIN",
      "ستاند QR للطباعة A5",
    ],
    featuresEn: [
      "Unlimited members during trial",
      "Apple Wallet, Google Wallet & web card",
      "Staff PIN access",
      "Printable A5 QR stand",
    ],
    ctaAr: "ابدأ 14 يوم مجانًا",
    ctaEn: "Start 14-day free trial",
    highlight: true,
    includes: ["members", "webcard", "staff", "qr"],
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
    includes: ["members", "webcard", "branding", "staff", "qr", "messages", "numbers"],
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
    includes: [
      "members",
      "webcard",
      "branding",
      "staff",
      "qr",
      "messages",
      "numbers",
      "support",
      "setup",
      "updates",
    ],
  },
];
