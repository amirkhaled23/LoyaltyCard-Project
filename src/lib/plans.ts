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
  /** Every plan includes every feature — kept for backward compatibility. */
  includes: string[];
}

export const TRIAL_DAYS = 14;

/**
 * The single shared feature list included with every billing choice:
 * 14-day free trial, Monthly, and Yearly all unlock the exact same product.
 */
export interface PlanFeatureRow {
  key: string;
  labelEn: string;
  labelAr: string;
}

export const PLAN_FEATURES: PlanFeatureRow[] = [
  { key: "members", labelEn: "Unlimited members", labelAr: "أعضاء غير محدودين" },
  {
    key: "webcard",
    labelEn: "Apple Wallet, Google Wallet & web card",
    labelAr: "كارت Apple وGoogle Wallet والويب",
  },
  {
    key: "branding",
    labelEn: "Your shop's colours and logo",
    labelAr: "ألوان ولوجو محلك",
  },
  {
    key: "staff",
    labelEn: "Staff screen with a PIN",
    labelAr: "شاشة موظف بكود PIN",
  },
  {
    key: "qr",
    labelEn: "Printable A5 QR stand",
    labelAr: "ستاند QR للطباعة A5",
  },
  {
    key: "messages",
    labelEn: "WhatsApp messages to members who stopped coming",
    labelAr: "رسائل واتساب للعملاء اللي غابوا",
  },
  {
    key: "numbers",
    labelEn: "Weekly owner numbers",
    labelAr: "تقرير الأرقام الأسبوعي",
  },
  {
    key: "support",
    labelEn: "Priority support",
    labelAr: "أولوية في الدعم الفني",
  },
  {
    key: "setup",
    labelEn: "Assisted card and stand setup",
    labelAr: "تجهيز الكارت والستاند معاك",
  },
  {
    key: "updates",
    labelEn: "Every future update included",
    labelAr: "كل التحديثات الجديدة مجانًا",
  },
];

const ALL_FEATURE_KEYS = PLAN_FEATURES.map((f) => f.key);
const ALL_FEATURES_EN = PLAN_FEATURES.map((f) => f.labelEn);
const ALL_FEATURES_AR = PLAN_FEATURES.map((f) => f.labelAr);

export const PLANS: PlanSpec[] = [
  {
    id: "trial",
    nameAr: "تجربة 14 يوم مجانًا",
    nameEn: "14-day free trial",
    badgeAr: null,
    badgeEn: null,
    descAr: "مفيش أي رسوم. جرّب كل مميزات سيل بالكامل من غير كارت.",
    descEn: "Nothing is charged. Try the entire product with no card required.",
    priceEgp: 0,
    priceLabelAr: "0 ج.م لمدة 14 يوم، ثم 399 ج.م / شهريًا",
    priceLabelEn: "0 EGP for 14 days, then 399 EGP / mo",
    featuresAr: ALL_FEATURES_AR,
    featuresEn: ALL_FEATURES_EN,
    ctaAr: "ابدأ التجربة المجانية",
    ctaEn: "Start the free trial",
    highlight: true,
    includes: ALL_FEATURE_KEYS,
  },
  {
    id: "monthly",
    nameAr: "شهريًا",
    nameEn: "Monthly",
    badgeAr: null,
    badgeEn: null,
    descAr: "ادفع كل شهر بكل المميزات، وتقدر توقف في أي وقت.",
    descEn: "Pay every month with full access, and cancel anytime.",
    priceEgp: 399,
    priceLabelAr: "399 ج.م / شهريًا",
    priceLabelEn: "399 EGP / month",
    featuresAr: ALL_FEATURES_AR,
    featuresEn: ALL_FEATURES_EN,
    ctaAr: "اشترك شهريًا",
    ctaEn: "Subscribe monthly",
    highlight: false,
    includes: ALL_FEATURE_KEYS,
  },
  {
    id: "yearly",
    nameAr: "سنويًا",
    nameEn: "Yearly",
    badgeAr: "وفّر شهرين",
    badgeEn: "Save 2 months",
    descAr: "ادفع مرة واحدة للسنة كلها ووفّر 798 ج.م.",
    descEn: "Pay once for the full year and save 798 EGP.",
    priceEgp: 3990,
    priceLabelAr: "3,990 ج.م / سنويًا",
    priceLabelEn: "3,990 EGP / year",
    featuresAr: ALL_FEATURES_AR,
    featuresEn: ALL_FEATURES_EN,
    ctaAr: "اشترك سنويًا",
    ctaEn: "Subscribe yearly",
    highlight: false,
    includes: ALL_FEATURE_KEYS,
  },
];
