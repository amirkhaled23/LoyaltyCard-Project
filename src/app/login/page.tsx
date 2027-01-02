"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { SealMark } from "@/components/SealMark";
import { PLANS } from "@/lib/plans";
import { toWesternDigits } from "@/lib/phone";
import {
  isEmailNotConfirmedError,
  mapAuthError,
} from "@/lib/auth-errors";

const copy = {
  en: {
    brand: "Seal",
    backHome: "Back to home",
    ownerTab: "Owner",
    staffTab: "Staff",
    // Customer deflection accordion
    customerTitle: "Want a shop's loyalty card?",
    customerSubtitle: "You don't need an account here.",
    customerToggle: "How to get a card",
    customerSteps:
      "Scan the shop's QR code at the counter with your phone camera, type your name and number, and save the card directly to Apple Wallet, Google Wallet, or your browser.",
    // Left showcase panel
    showcaseSignupBadge: "14-day free trial · No card needed",
    showcaseSignupTitlePrefix: "Launch your",
    showcaseSignupTitleAccent: "loyalty program",
    showcaseSignupLead:
      "Turn first-time visitors into regulars with a card that lives right inside their phone wallet.",
    showcaseLoginBadge: "Owner workspace",
    showcaseLoginTitlePrefix: "Welcome back to",
    showcaseLoginTitleAccent: "your regulars",
    showcaseLoginLead:
      "Check today's visits, see who is one stamp away, and reach members in seconds.",
    showcaseStaffBadge: "Counter mode",
    showcaseStaffTitlePrefix: "Stamp & redeem",
    showcaseStaffTitleAccent: "in two taps",
    showcaseStaffLead:
      "Open your shop's counter screen with your PIN to scan customer QR codes quickly and offline.",
    showcaseFeatures: [
      "Works in Apple Wallet, Google Wallet & web",
      "Live visit analytics & repeat rate",
      "Automated birthday & win-back alerts",
      "Fast QR scanning & staff PIN screen",
    ],
    showcaseFooter: "399 EGP / month after 14-day free trial · Cancel anytime",
    previewCardFallback: "Roast & Co.",
    previewReward: "Free coffee",
    previewRewardLabel: "Reward",
    previewStampsLabel: "Stamps",
    previewWalletLabel: "Apple & Google Wallet",
    // Headings
    loginTitle: "Sign in to your shop",
    loginSubtitle: "Manage your digital loyalty card and customers.",
    signupTitle: "Create your account",
    signupSubtitle: "Set up your loyalty card in under 5 minutes.",
    signupPerk: "No credit card required · Cancel anytime",
    staffTitle: "Staff sign in",
    staffSubtitle: "Enter your shop code and staff PIN to open the stamp counter.",
    // Fields
    fullNameLabel: "Full name",
    fullNamePlaceholder: "e.g. Omar Hassan",
    brandNameLabel: "Brand or shop name",
    brandNamePlaceholder: "Your café, salon, or shop name",
    phoneLabel: "Phone number",
    phonePlaceholder: "10 0123 4567",
    phoneHint: "For onboarding support — never shared.",
    shopSlugLabel: "Shop code (slug)",
    shopSlugPlaceholder: "e.g. nakhla-cafe",
    shopSlugHint: "Ask the shop owner — it is the shop code they gave you.",
    staffPinLabel: "Staff PIN",
    staffSubmit: "Open staff page",
    googleBtn: "Continue with Google",
    or: "or",
    emailLabel: "Email address",
    emailPlaceholder: "you@yourshop.com",
    passwordLabel: "Password",
    passwordReq: "At least 8 characters",
    showPassword: "Show password",
    hidePassword: "Hide password",
    submitLogin: "Sign in",
    submitSignup: "Create account",
    loading: "Please wait...",
    switchToSignup: "New to Seal? Create an account",
    switchToLogin: "Already have an account? Sign in",
    forgotPassword: "Forgot password?",
    termsPrefix: "By creating an account, you agree to our",
    termsLink: "Terms",
    termsAnd: "and",
    privacyLink: "Privacy Policy",
    // Confirmation screen
    confirmTitle: "Check your email",
    confirmDesc: (email: string) =>
      `We sent a confirmation link to ${email}. Open it to activate your account and finish setting up your shop.`,
    resendBtn: "Resend confirmation email",
    resendCooldown: (sec: number) => `Resend available in ${sec}s`,
    resendSent: "Confirmation email sent. Please check your inbox and spam folder.",
    // Errors
    errFullNameRequired: "Please enter your full name (at least 2 characters)",
    errBrandNameRequired: "Please enter your shop or brand name",
    errPhoneInvalid: "Enter a valid Egyptian mobile (e.g. 010 1234 5678)",
    errEmailRequired: "Please enter a valid email address",
    errPasswordMin: "Password must be at least 8 characters",
    errPasswordRequired: "Please enter your password",
    errShopCodeRequired: "Please enter the shop code first",
    errPinRequired: "Staff PIN must be 4 to 12 digits",
    errStaffInvalid: "Invalid shop code or staff PIN",
    errStaffRateLimit: "Too many attempts — please wait 10 minutes and try again",
    errNetwork: "Network error, please try again",
    errCallback: "Could not complete sign-in. Please try again.",
    // Notices
    selectedPlanLabel: "Selected plan",
    changePlan: "Change plan",
    signInWithEmail: "Sign in with this email",
    sessionExpiredNotice: "Your session expired. Sign in again to continue.",
    freeTrialShort: "14 days free",
    currencyShort: "EGP",
  },
  ar: {
    brand: "سيل",
    backHome: "الرجوع للرئيسية",
    ownerTab: "صاحب المحل",
    staffTab: "الموظف",
    // Customer deflection accordion
    customerTitle: "بتدور على كارت ولاء لمحل؟",
    customerSubtitle: "مش محتاج تعمل حساب هنا.",
    customerToggle: "إزاي تاخد كارتك؟",
    customerSteps:
      "امسح كود الـ QR الموجود على كاشير المحل بكاميرا موبايلك، اكتب اسمك ورقمك، واحفظ الكارت فوراً في Apple Wallet أو Google Wallet أو المتصفح.",
    // Left showcase panel
    showcaseSignupBadge: "14 يوم تجربة مجانية · بدون بطاقة",
    showcaseSignupTitlePrefix: "أطلق برنامج",
    showcaseSignupTitleAccent: "ولاء عملائك",
    showcaseSignupLead:
      "حوّل الزوار الجدد لعملاء دايمين بكارت ولاء محفوظ جوه محفظة موبايلهم.",
    showcaseLoginBadge: "لوحة صاحب المحل",
    showcaseLoginTitlePrefix: "أهلاً بيك تاني مع",
    showcaseLoginTitleAccent: "عملائك الدائمين",
    showcaseLoginLead:
      "تابع زيارات اليوم، شوف مين قرب ياخد مكافأته، وتواصل معاهم في ثواني.",
    showcaseStaffBadge: "وضع الكاشير",
    showcaseStaffTitlePrefix: "ختم ومكافأة",
    showcaseStaffTitleAccent: "في لمستين",
    showcaseStaffLead:
      "افتح شاشة الموظف بالكود الخاص بيك لمسح كروت العملاء بسرعة وحتى بدون إنترنت.",
    showcaseFeatures: [
      "شغال على Apple Wallet وGoogle Wallet والويب",
      "تحليلات فورية للزيارات ومعدل الرجوع",
      "تنبيهات تلقائية لأعياد الميلاد واسترجاع العملاء",
      "مسح QR سريع وشاشة موظفين برقم PIN",
    ],
    showcaseFooter: "399 ج.م / شهرياً بعد 14 يوم تجربة مجانية · إلغاء في أي وقت",
    previewCardFallback: "كافيه النخلة",
    previewReward: "قهوة مجانية",
    previewRewardLabel: "المكافأة",
    previewStampsLabel: "الأختام",
    previewWalletLabel: "Apple & Google Wallet",
    // Headings
    loginTitle: "سجّل دخول لمحلك",
    loginSubtitle: "أدر كارت الولاء وعملاء محلك من مكان واحد.",
    signupTitle: "اعمل حساب محلك",
    signupSubtitle: "جهّز كارت ولاء محلك في أقل من 5 دقائق.",
    signupPerk: "بدون بطاقة بنكية · إلغاء في أي وقت",
    staffTitle: "دخول الموظف",
    staffSubtitle: "اكتب كود المحل وكود الموظف (PIN) لفتح صفحة الأختام.",
    // Fields
    fullNameLabel: "الاسم الكامل",
    fullNamePlaceholder: "مثال: عمر حسن",
    brandNameLabel: "اسم البراند أو المحل",
    brandNamePlaceholder: "اسم الكافيه أو الصالون أو المحل",
    phoneLabel: "رقم الموبايل",
    phonePlaceholder: "10 0123 4567",
    phoneHint: "لمساعدتك في تجهيز كارتك — لا نشاركه أبداً.",
    shopSlugLabel: "كود المحل",
    shopSlugPlaceholder: "مثال: nakhla-cafe",
    shopSlugHint: "خده من صاحب المحل — هو الكود اللي بيدخله الموظفين.",
    staffPinLabel: "كود الموظف (PIN)",
    staffSubmit: "فتح صفحة الموظف",
    googleBtn: "المتابعة باستخدام Google",
    or: "أو",
    emailLabel: "البريد الإلكتروني",
    emailPlaceholder: "you@yourshop.com",
    passwordLabel: "كلمة السر",
    passwordReq: "8 حروف على الأقل",
    showPassword: "إظهار كلمة السر",
    hidePassword: "إخفاء كلمة السر",
    submitLogin: "دخول",
    submitSignup: "إنشاء حساب",
    loading: "لحظة...",
    switchToSignup: "جديد على سيل؟ أنشئ حسابك",
    switchToLogin: "عندك حساب بالفعل؟ سجل دخول",
    forgotPassword: "نسيت كلمة السر؟",
    termsPrefix: "بإنشائك حساباً فأنت توافق على",
    termsLink: "الشروط",
    termsAnd: "و",
    privacyLink: "سياسة الخصوصية",
    // Confirmation screen
    confirmTitle: "راجع بريدك الإلكتروني",
    confirmDesc: (email: string) =>
      `بعتنالك رسالة تأكيد على ${email}. افتح الرابط اللي جواها عشان تفعّل حسابك وتكمّل تجهيز محلك.`,
    resendBtn: "إعادة إرسال رسالة التأكيد",
    resendCooldown: (sec: number) => `يمكنك إعادة الإرسال بعد ${sec} ثانية`,
    resendSent: "تم إرسال رسالة التأكيد — راجع صندوق الوارد والـ Spam.",
    // Errors
    errFullNameRequired: "اكتب اسمك الكامل (حرفين على الأقل)",
    errBrandNameRequired: "اكتب اسم المحل أو البراند",
    errPhoneInvalid: "اكتب رقم موبايل مصري صحيح (مثال: 010 1234 5678)",
    errEmailRequired: "اكتب بريد إلكتروني صحيح",
    errPasswordMin: "كلمة السر لازم تكون 8 حروف على الأقل",
    errPasswordRequired: "اكتب كلمة السر",
    errShopCodeRequired: "اكتب كود المحل الأول",
    errPinRequired: "كود الموظف لازم يكون من 4 إلى 12 رقم",
    errStaffInvalid: "بيانات الدخول غير صحيحة",
    errStaffRateLimit: "محاولات كتير — استنى 10 دقايق وجرّب تاني",
    errNetwork: "في مشكلة في الإنترنت، جرّب تاني",
    errCallback: "تعذّر إكمال تسجيل الدخول — جرّب تاني",
    // Notices
    selectedPlanLabel: "الباقة المختارة",
    changePlan: "غيّر الباقة",
    signInWithEmail: "سجّل دخول بالإيميل ده",
    sessionExpiredNotice: "جلستك انتهت. سجّل دخول تاني عشان تكمل.",
    freeTrialShort: "14 يوم مجاناً",
    currencyShort: "ج.م",
  },
} as const;

function sanitizeNext(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return null;
  }
  return raw;
}

/**
 * Validates & normalizes an Egyptian mobile number (accepts 010..., 10...,
 * 2010..., +2010..., Arabic-Indic digits) or a standard +country number.
 */
function normalizeEgyptPhone(raw: string): string | null {
  const cleaned = toWesternDigits(raw).replace(/[\s\-().]/g, "");
  if (!cleaned) return null;

  if (cleaned.startsWith("+") && !cleaned.startsWith("+20")) {
    return /^\+[1-9]\d{7,14}$/.test(cleaned) ? cleaned : null;
  }

  let digits = cleaned.replace(/^\+/, "");
  if (digits.startsWith("20") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }

  if (/^1[0125]\d{8}$/.test(digits)) {
    return `+20${digits}`;
  }

  return null;
}

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "S";
  if (words.length === 1) return words[0].slice(0, 1).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

export default function LoginPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];
  const ar = lang === "ar";

  const [role, setRole] = useState<"owner" | "staff">("owner");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [customerHelpOpen, setCustomerHelpOpen] = useState(false);

  // Owner signup extra fields
  const [fullName, setFullName] = useState("");
  const [brandName, setBrandName] = useState("");
  const [phone, setPhone] = useState("");

  // Shared auth fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopSlug, setShopSlug] = useState("");
  const [staffPin, setStaffPin] = useState("");

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    brandName?: string;
    phone?: string;
    email?: string;
    password?: string;
    slug?: string;
    pin?: string;
  }>({});
  const [info, setInfo] = useState<string | null>(null);
  const [awaitingConfirm, setAwaitingConfirm] = useState(false);
  const [duplicateEmail, setDuplicateEmail] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const [planParam, setPlanParam] = useState<"monthly" | "yearly" | null>(null);
  const [nextParam, setNextParam] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") === "auth_callback_failed") {
      setError(t.errCallback);
    }
    if (params.get("reason") === "session_expired") {
      setSessionExpired(true);
    }
    setNextParam(sanitizeNext(params.get("next")));

    const rawPlan = params.get("plan");
    const hasPaidPlan = rawPlan === "monthly" || rawPlan === "yearly";
    if (hasPaidPlan) setPlanParam(rawPlan);

    const rawMode = params.get("mode");
    if (rawMode === "signup") {
      setMode("signup");
    } else if (rawMode === "login") {
      setMode("login");
    } else if (hasPaidPlan) {
      setMode("signup");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function authCallbackUrl(intent: "login" | "signup"): string {
    const next =
      intent === "signup"
        ? planParam
          ? `/onboarding?plan=${planParam}`
          : "/onboarding"
        : planParam
        ? `/pay?plan=${planParam}`
        : nextParam || "/app";
    return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  }

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleResendConfirmation() {
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError(t.errEmailRequired);
      return;
    }
    if (cooldown > 0 || resending) return;

    setError(null);
    setInfo(null);
    setResending(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error: err } = await supabase.auth.resend({
        type: "signup",
        email: cleanEmail,
        options: {
          emailRedirectTo: authCallbackUrl("signup"),
        },
      });
      if (err) {
        setError(mapAuthError(err.message, lang));
        return;
      }
      setInfo(t.resendSent);
      setCooldown(60);
    } catch {
      setError(t.errNetwork);
    } finally {
      setResending(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    setInfo(null);
    setDuplicateEmail(false);
    setGoogleLoading(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error: err } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: authCallbackUrl(mode),
        },
      });
      if (err) {
        setError(mapAuthError(err.message, lang));
        setGoogleLoading(false);
        return;
      }
      if (data?.url) {
        window.location.assign(data.url);
      } else {
        setGoogleLoading(false);
      }
    } catch {
      setError(t.errNetwork);
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setInfo(null);
    setShowResend(false);
    setDuplicateEmail(false);

    const nextFieldErrors: typeof fieldErrors = {};
    const cleanFullName = fullName.trim();
    const cleanBrandName = brandName.trim();
    const cleanEmail = email.trim();
    const normalizedPhone = normalizeEgyptPhone(phone);

    if (mode === "signup") {
      if (cleanFullName.length < 2) {
        nextFieldErrors.fullName = t.errFullNameRequired;
      }
      if (cleanBrandName.length < 2) {
        nextFieldErrors.brandName = t.errBrandNameRequired;
      }
      if (!normalizedPhone) {
        nextFieldErrors.phone = t.errPhoneInvalid;
      }
    }

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextFieldErrors.email = t.errEmailRequired;
    }

    if (mode === "signup" && password.length < 8) {
      nextFieldErrors.password = t.errPasswordMin;
    } else if (mode === "login" && password.length === 0) {
      nextFieldErrors.password = t.errPasswordRequired;
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setLoading(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      if (mode === "login") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (err) {
          if (isEmailNotConfirmedError(err.message)) {
            setShowResend(true);
          }
          setError(mapAuthError(err.message, lang));
          setLoading(false);
          return;
        }
        router.push(planParam ? `/pay?plan=${planParam}` : nextParam || "/app");
        router.refresh();
      } else {
        try {
          sessionStorage.setItem("seal_signup_brand", cleanBrandName);
        } catch {
          // ignore storage errors
        }

        const { data, error: err } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: authCallbackUrl("signup"),
            data: {
              full_name: cleanFullName,
              brand_name: cleanBrandName,
              phone: normalizedPhone,
            },
          },
        });
        if (err) {
          if (
            /already registered|already been registered|already exists|email address is already/i.test(
              err.message
            )
          ) {
            setDuplicateEmail(true);
          }
          setError(mapAuthError(err.message, lang));
          setLoading(false);
          return;
        }
        // Supabase returns an empty identities array instead of an error for
        // existing confirmed accounts when email confirmation is enabled.
        if (
          data?.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          setDuplicateEmail(true);
          setError(mapAuthError("user already registered", lang));
          setLoading(false);
          return;
        }
        if (data?.session) {
          router.push(planParam ? `/onboarding?plan=${planParam}` : "/onboarding");
          router.refresh();
          return;
        }
        setAwaitingConfirm(true);
        setShowResend(true);
        setCooldown(60);
        setLoading(false);
      }
    } catch {
      setError(t.errNetwork);
      setLoading(false);
    }
  }

  async function handleStaffSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setInfo(null);

    const cleanSlug = shopSlug.trim();
    const cleanPin = staffPin.trim();
    if (!cleanSlug) {
      setFieldErrors({ slug: t.errShopCodeRequired });
      return;
    }
    if (cleanPin.length < 4 || cleanPin.length > 12) {
      setFieldErrors({ pin: t.errPinRequired });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/staff/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: cleanSlug, pin: cleanPin }),
      });
      const data = (await res.json()) as { slug?: string; error?: string };
      if (!res.ok || !data.slug) {
        setError(res.status === 429 ? t.errStaffRateLimit : t.errStaffInvalid);
        setLoading(false);
        return;
      }
      router.push(`/s/${data.slug}`);
      router.refresh();
    } catch {
      setError(t.errNetwork);
      setLoading(false);
    }
  }

  const isBusy = loading || googleLoading;
  const selectedPlanSpec =
    PLANS.find((p) => p.id === (planParam ?? "trial")) ?? PLANS[0];

  const previewShopName =
    (mode === "signup" ? brandName.trim() : "") || t.previewCardFallback;

  const showcaseBadge =
    role === "staff"
      ? t.showcaseStaffBadge
      : mode === "signup"
      ? t.showcaseSignupBadge
      : t.showcaseLoginBadge;
  const showcasePrefix =
    role === "staff"
      ? t.showcaseStaffTitlePrefix
      : mode === "signup"
      ? t.showcaseSignupTitlePrefix
      : t.showcaseLoginTitlePrefix;
  const showcaseAccent =
    role === "staff"
      ? t.showcaseStaffTitleAccent
      : mode === "signup"
      ? t.showcaseSignupTitleAccent
      : t.showcaseLoginTitleAccent;
  const showcaseLead =
    role === "staff"
      ? t.showcaseStaffLead
      : mode === "signup"
      ? t.showcaseSignupLead
      : t.showcaseLoginLead;

  const passwordLongEnough = password.length >= 8;

  return (
    <div
      dir={ar ? "rtl" : "ltr"}
      className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,45%)_minmax(0,55%)] bg-[#FBF8F4] lg:bg-white"
    >
      {/* Left warm espresso showcase panel (desktop only — pinned to viewport height) */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-dvh flex-col justify-between bg-[#1F1B18] text-[#FBF8F4] px-10 py-7 xl:px-12 xl:py-9 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 18% 12%, rgba(168,83,42,0.28), transparent 55%), radial-gradient(circle at 88% 88%, rgba(217,185,159,0.1), transparent 45%)",
          }}
        />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <SealMark className="w-9 h-9 rounded-[11px]" />
            <span className="font-display text-[20px] font-bold tracking-tight text-[#FBF8F4]">
              {t.brand}
            </span>
          </Link>
        </div>

        <div className="relative z-10 space-y-5 my-auto py-4 max-w-[440px]">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D9B99F]/25 bg-white/6 px-3.5 py-1 text-[12px] font-medium text-[#E8CDB5]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C96B3D]" aria-hidden="true" />
              {showcaseBadge}
            </span>

            <h2
              className={`font-display text-[32px] xl:text-[38px] font-bold text-[#FBF8F4] ${
                ar ? "leading-[1.32] tracking-normal" : "leading-[1.1] tracking-[-0.025em]"
              }`}
            >
              {showcasePrefix}{" "}
              <span className="text-[#E08A5E]">{showcaseAccent}</span>
            </h2>

            <p className="text-[14.5px] leading-relaxed text-[#D8CEC4]">
              {showcaseLead}
            </p>
          </div>

          {/* Live mini Seal loyalty card preview */}
          <div
            aria-hidden="true"
            className="max-w-[348px] rounded-[20px] border border-white/12 bg-gradient-to-br from-[#2B2420] to-[#1A1614] p-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.4)] space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 shrink-0 rounded-[10px] bg-[#A8532A] flex items-center justify-center text-[13px] font-bold text-white">
                  {getMonogram(previewShopName)}
                </div>
                <div className="min-w-0">
                  <p
                    dir="auto"
                    className="truncate text-[14px] font-bold text-[#FBF8F4] leading-tight"
                  >
                    {previewShopName}
                  </p>
                  <p className="text-[11px] text-[#BFB2A6] mt-0.5">
                    {t.previewWalletLabel}
                  </p>
                </div>
              </div>
              <div className="text-end shrink-0">
                <p className="text-[10px] uppercase tracking-wider text-[#BFB2A6]">
                  {t.previewStampsLabel}
                </p>
                <p className="text-[17px] font-bold text-[#FBF8F4] tabular-nums leading-tight">
                  <bdi dir="ltr">6 / 8</bdi>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-8 gap-1.5">
              {Array.from({ length: 8 }).map((_, idx) => {
                const filled = idx < 6;
                return (
                  <span
                    key={idx}
                    className={`aspect-square rounded-full flex items-center justify-center ${
                      filled
                        ? "bg-[#A8532A] text-white"
                        : "border border-white/25 bg-white/4"
                    }`}
                  >
                    {filled && (
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </span>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-white/10 text-[12px]">
              <span className="text-[#BFB2A6]">{t.previewRewardLabel}</span>
              <span className="font-semibold text-[#E8CDB5]">{t.previewReward}</span>
            </div>
          </div>

          <ul className="space-y-2 pt-0.5">
            {t.showcaseFeatures.map((feat) => (
              <li key={feat} className="flex items-center gap-3 text-[13.5px] text-[#E6DDD4]">
                <span
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0 rounded-full bg-[#A8532A]/25 border border-[#C96B3D]/45 text-[#E8A582] inline-flex items-center justify-center"
                >
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-[12.5px] text-[#B8ABA0]">
          {t.showcaseFooter}
        </p>
      </aside>

      {/* Right auth panel */}
      <div className="flex flex-col min-h-dvh">
        <header className="w-full max-w-[640px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between shrink-0">
          <Link href="/" className="lg:hidden inline-flex items-center gap-2.5">
            <SealMark className="w-8 h-8 rounded-[10px]" />
            <span className="font-display text-[19px] font-bold text-[#1C1917]">
              {t.brand}
            </span>
          </Link>
          <Link
            href="/"
            className="hidden lg:inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={ar ? "rotate-180" : ""}
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
            <span>{t.backHome}</span>
          </Link>
          <LanguageToggle />
        </header>

        <main className="flex-1 flex items-center justify-center px-5 pb-10 pt-2 sm:px-8">
          <div className="w-full max-w-[440px] space-y-5">
            {/* Customer deflection helper */}
            {!awaitingConfirm && (
              <div className="rounded-[16px] border border-[#E7DFD6] bg-[#F7F3EF] px-4 py-3.5">
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 h-8 w-8 shrink-0 rounded-[10px] bg-white border border-[#E7DFD6] text-[#A8532A] inline-flex items-center justify-center"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="2" y="5" width="20" height="14" rx="3" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold text-[#1C1917] leading-snug">
                      {t.customerTitle}
                    </p>
                    <p className="text-[12.5px] text-[#57534E] mt-0.5">
                      {t.customerSubtitle}
                    </p>
                    <button
                      type="button"
                      aria-expanded={customerHelpOpen}
                      onClick={() => setCustomerHelpOpen((v) => !v)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#A8532A] hover:underline cursor-pointer"
                    >
                      <span>{t.customerToggle}</span>
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className={`transition-transform ${customerHelpOpen ? "rotate-180" : ""}`}
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>
                    {customerHelpOpen && (
                      <p className="mt-2 pt-2 border-t border-[#E7DFD6] text-[12.5px] leading-relaxed text-[#57534E]">
                        {t.customerSteps}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Main auth card (framed on mobile cream bg, clean & open on desktop white bg) */}
            <div className="bg-white rounded-[24px] p-6 sm:p-7 lg:p-0 border border-[#EAE4DC] lg:border-0 shadow-[0_1px_2px_rgba(28,25,23,.05),0_12px_32px_rgba(28,25,23,.06)] lg:shadow-none space-y-5">
              {/* Owner / Staff Switcher */}
              {!awaitingConfirm && (
                <div
                  className="grid grid-cols-2 p-1 rounded-[14px] bg-[#F7F3EF] border border-[#E7DFD6]"
                  role="tablist"
                  aria-label={ar ? "نوع الحساب" : "Account type"}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={role === "owner"}
                    onClick={() => {
                      setRole("owner");
                      setError(null);
                      setFieldErrors({});
                      setInfo(null);
                    }}
                    className={`h-10 rounded-[10px] text-[13.5px] font-semibold transition-colors cursor-pointer ${
                      role === "owner"
                        ? "bg-white text-[#1C1917] shadow-[0_1px_3px_rgba(28,25,23,0.08)]"
                        : "text-[#57534E] hover:text-[#1C1917]"
                    }`}
                  >
                    {t.ownerTab}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={role === "staff"}
                    onClick={() => {
                      setRole("staff");
                      setError(null);
                      setFieldErrors({});
                      setInfo(null);
                    }}
                    className={`h-10 rounded-[10px] text-[13.5px] font-semibold transition-colors cursor-pointer ${
                      role === "staff"
                        ? "bg-white text-[#1C1917] shadow-[0_1px_3px_rgba(28,25,23,0.08)]"
                        : "text-[#57534E] hover:text-[#1C1917]"
                    }`}
                  >
                    {t.staffTab}
                  </button>
                </div>
              )}

              {role === "staff" ? (
                <>
                  <div className="space-y-1">
                    <h1 className="font-display text-[26px] font-bold text-[#1C1917] leading-tight">
                      {t.staffTitle}
                    </h1>
                    <p className="text-[14px] text-[#57534E]">{t.staffSubtitle}</p>
                  </div>

                  <form onSubmit={handleStaffSubmit} noValidate className="space-y-4">
                    <div>
                      <label
                        htmlFor="staff-slug"
                        className="block text-[13px] font-semibold text-[#1C1917] mb-1.5"
                      >
                        {t.shopSlugLabel}
                      </label>
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 start-0 w-11 flex items-center justify-center text-[#78716C]"
                        >
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 9l1.5-5h15L21 9" />
                            <path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9" />
                            <path d="M9 21V13h6v8" />
                          </svg>
                        </span>
                        <input
                          id="staff-slug"
                          type="text"
                          dir="ltr"
                          value={shopSlug}
                          aria-invalid={fieldErrors.slug ? true : undefined}
                          aria-describedby={fieldErrors.slug ? "staff-slug-error" : "staff-slug-hint"}
                          onChange={(e) => {
                            setShopSlug(e.target.value);
                            if (fieldErrors.slug) setFieldErrors((p) => ({ ...p, slug: undefined }));
                          }}
                          placeholder={t.shopSlugPlaceholder}
                          className={`w-full h-[48px] ps-11 pe-4 rounded-[12px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#8A8178] focus:bg-white focus:outline-2 focus:outline-[#A8532A] ${
                            fieldErrors.slug ? "border-[#C0362C]" : "border-[#E7DFD6]"
                          }`}
                        />
                      </div>
                      {fieldErrors.slug ? (
                        <p id="staff-slug-error" className="mt-1.5 text-[12.5px] font-medium text-[#C0362C]" role="alert">
                          {fieldErrors.slug}
                        </p>
                      ) : (
                        <p id="staff-slug-hint" className="mt-1 text-[12px] text-[#78716C]">
                          {t.shopSlugHint}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="staff-pin"
                        className="block text-[13px] font-semibold text-[#1C1917] mb-1.5"
                      >
                        {t.staffPinLabel}
                      </label>
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 start-0 w-11 flex items-center justify-center text-[#78716C]"
                        >
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                          </svg>
                        </span>
                        <input
                          id="staff-pin"
                          type="password"
                          inputMode="numeric"
                          dir="ltr"
                          value={staffPin}
                          aria-invalid={fieldErrors.pin ? true : undefined}
                          aria-describedby={fieldErrors.pin ? "staff-pin-error" : undefined}
                          onChange={(e) => {
                            setStaffPin(e.target.value);
                            if (fieldErrors.pin) setFieldErrors((p) => ({ ...p, pin: undefined }));
                          }}
                          placeholder="••••"
                          className={`w-full h-[48px] ps-11 pe-4 rounded-[12px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#8A8178] focus:bg-white focus:outline-2 focus:outline-[#A8532A] ${
                            fieldErrors.pin ? "border-[#C0362C]" : "border-[#E7DFD6]"
                          }`}
                        />
                      </div>
                      {fieldErrors.pin && (
                        <p id="staff-pin-error" className="mt-1.5 text-[12.5px] font-medium text-[#C0362C]" role="alert">
                          {fieldErrors.pin}
                        </p>
                      )}
                    </div>

                    {error && (
                      <p
                        className="text-[13px] text-[#C0362C] font-medium bg-[#C0362C]/8 px-3.5 py-2.5 rounded-[12px]"
                        role="alert"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isBusy}
                      className="w-full h-[50px] rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15.5px] font-semibold shadow-[0_2px_10px_rgba(168,83,42,0.22)] transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {loading ? t.loading : t.staffSubmit}
                    </button>
                  </form>
                </>
              ) : awaitingConfirm ? (
                <div className="space-y-4 py-2">
                  <div className="h-12 w-12 rounded-[14px] bg-[#FBF3EE] border border-[#E7DFD6] text-[#A8532A] inline-flex items-center justify-center">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="4" width="20" height="16" rx="3" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  </div>

                  <div className="space-y-1.5">
                    <h1 className="font-display text-[24px] font-bold text-[#1C1917]">
                      {t.confirmTitle}
                    </h1>
                    <p className="text-[14px] text-[#57534E] leading-relaxed">
                      {t.confirmDesc(email.trim())}
                    </p>
                  </div>

                  {info && (
                    <p className="text-[13px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 rounded-[12px]">
                      {info}
                    </p>
                  )}

                  {error && (
                    <p
                      className="text-[13px] text-[#C0362C] font-medium bg-[#C0362C]/8 px-3.5 py-2.5 rounded-[12px]"
                      role="alert"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleResendConfirmation()}
                    disabled={cooldown > 0 || resending}
                    className="w-full h-[48px] rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14.5px] font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {resending
                      ? t.loading
                      : cooldown > 0
                      ? t.resendCooldown(cooldown)
                      : t.resendBtn}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAwaitingConfirm(false);
                      setMode("login");
                      setError(null);
                      setInfo(null);
                    }}
                    className="w-full min-h-[44px] text-center text-[13.5px] font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                  >
                    {t.switchToLogin}
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    {mode === "signup" && (
                      <p className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#A8532A]">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
                        </svg>
                        <span>{t.signupPerk}</span>
                      </p>
                    )}
                    <h1 className="font-display text-[26px] font-bold text-[#1C1917] leading-tight">
                      {mode === "login" ? t.loginTitle : t.signupTitle}
                    </h1>
                    <p className="text-[14px] text-[#57534E]">
                      {mode === "login" ? t.loginSubtitle : t.signupSubtitle}
                    </p>
                  </div>

                  {sessionExpired && !error && !info && (
                    <p
                      role="status"
                      className="rounded-[12px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[13px] font-medium text-amber-900"
                    >
                      {t.sessionExpiredNotice}
                    </p>
                  )}

                  {mode === "signup" && (
                    <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#A8532A]/20 bg-[#FBF3EE] px-3.5 py-2 text-[13px]">
                      <div className="min-w-0">
                        <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-[#8B411F]">
                          {t.selectedPlanLabel}
                        </span>
                        <span className="font-semibold text-[#1C1917] tabular-nums">
                          {selectedPlanSpec.priceEgp === 0
                            ? ar
                              ? "تجربة مجانية 14 يوم · بدون بطاقة"
                              : "14-day free trial · No card needed"
                            : `${ar ? selectedPlanSpec.nameAr : selectedPlanSpec.nameEn} · ${selectedPlanSpec.priceEgp} ${t.currencyShort}`}
                        </span>
                      </div>
                      <Link
                        href="/pricing"
                        className="shrink-0 min-h-[36px] inline-flex items-center px-2 text-[12.5px] font-semibold text-[#8B411F] hover:underline"
                      >
                        {t.changePlan}
                      </Link>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
                    {mode === "signup" && (
                      <>
                        <div>
                          <label
                            htmlFor="auth-full-name"
                            className="block text-[13px] font-semibold text-[#1C1917] mb-1.5"
                          >
                            {t.fullNameLabel} <span className="text-[#C0362C]">*</span>
                          </label>
                          <div className="relative">
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 start-0 w-11 flex items-center justify-center text-[#78716C]"
                            >
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                <circle cx="12" cy="7" r="4" />
                              </svg>
                            </span>
                            <input
                              id="auth-full-name"
                              type="text"
                              autoComplete="name"
                              value={fullName}
                              aria-invalid={fieldErrors.fullName ? true : undefined}
                              aria-describedby={fieldErrors.fullName ? "auth-full-name-error" : undefined}
                              onChange={(e) => {
                                setFullName(e.target.value);
                                if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                              }}
                              placeholder={t.fullNamePlaceholder}
                              className={`w-full h-[46px] ps-11 pe-4 rounded-[12px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#8A8178] focus:bg-white focus:outline-2 focus:outline-[#A8532A] ${
                                fieldErrors.fullName ? "border-[#C0362C]" : "border-[#E7DFD6]"
                              }`}
                            />
                          </div>
                          {fieldErrors.fullName && (
                            <p id="auth-full-name-error" className="mt-1 text-[12.5px] font-medium text-[#C0362C]" role="alert">
                              {fieldErrors.fullName}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="auth-brand-name"
                            className="block text-[13px] font-semibold text-[#1C1917] mb-1.5"
                          >
                            {t.brandNameLabel} <span className="text-[#C0362C]">*</span>
                          </label>
                          <div className="relative">
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 start-0 w-11 flex items-center justify-center text-[#78716C]"
                            >
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M3 9l1.5-5h15L21 9" />
                                <path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9" />
                                <path d="M9 21V13h6v8" />
                              </svg>
                            </span>
                            <input
                              id="auth-brand-name"
                              type="text"
                              autoComplete="organization"
                              value={brandName}
                              aria-invalid={fieldErrors.brandName ? true : undefined}
                              aria-describedby={fieldErrors.brandName ? "auth-brand-name-error" : undefined}
                              onChange={(e) => {
                                setBrandName(e.target.value);
                                if (fieldErrors.brandName) setFieldErrors((p) => ({ ...p, brandName: undefined }));
                              }}
                              placeholder={t.brandNamePlaceholder}
                              className={`w-full h-[46px] ps-11 pe-4 rounded-[12px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#8A8178] focus:bg-white focus:outline-2 focus:outline-[#A8532A] ${
                                fieldErrors.brandName ? "border-[#C0362C]" : "border-[#E7DFD6]"
                              }`}
                            />
                          </div>
                          {fieldErrors.brandName && (
                            <p id="auth-brand-name-error" className="mt-1 text-[12.5px] font-medium text-[#C0362C]" role="alert">
                              {fieldErrors.brandName}
                            </p>
                          )}
                        </div>
                      </>
                    )}

                    <div>
                      <label
                        htmlFor="auth-email"
                        className="block text-[13px] font-semibold text-[#1C1917] mb-1.5"
                      >
                        {t.emailLabel} {mode === "signup" && <span className="text-[#C0362C]">*</span>}
                      </label>
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 start-0 w-11 flex items-center justify-center text-[#78716C]"
                        >
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="2" y="4" width="20" height="16" rx="3" />
                            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                          </svg>
                        </span>
                        <input
                          id="auth-email"
                          type="email"
                          autoComplete="email"
                          dir="ltr"
                          value={email}
                          aria-invalid={fieldErrors.email ? true : undefined}
                          aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                            if (duplicateEmail) setDuplicateEmail(false);
                          }}
                          placeholder={t.emailPlaceholder}
                          className={`w-full h-[46px] ps-11 pe-4 rounded-[12px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#8A8178] focus:bg-white focus:outline-2 focus:outline-[#A8532A] ${
                            fieldErrors.email ? "border-[#C0362C]" : "border-[#E7DFD6]"
                          }`}
                        />
                      </div>
                      {fieldErrors.email && (
                        <p id="auth-email-error" className="mt-1 text-[12.5px] font-medium text-[#C0362C]" role="alert">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>

                    {mode === "signup" && (
                      <div>
                        <label
                          htmlFor="auth-phone"
                          className="block text-[13px] font-semibold text-[#1C1917] mb-1.5"
                        >
                          {t.phoneLabel} <span className="text-[#C0362C]">*</span>
                        </label>
                        <div
                          dir="ltr"
                          className={`flex items-center h-[46px] rounded-[12px] border bg-[#FBF8F4] overflow-hidden focus-within:bg-white focus-within:outline-2 focus-within:outline-[#A8532A] ${
                            fieldErrors.phone ? "border-[#C0362C]" : "border-[#E7DFD6]"
                          }`}
                        >
                          <span className="h-full px-3 inline-flex items-center gap-1.5 border-r border-[#E7DFD6] bg-[#F3EDE6] text-[13px] font-semibold text-[#1C1917] shrink-0 select-none">
                            <span className="text-[11px] font-bold text-[#78716C]">EG</span>
                            <span className="tabular-nums">+20</span>
                          </span>
                          <input
                            id="auth-phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            value={phone}
                            aria-invalid={fieldErrors.phone ? true : undefined}
                            aria-describedby={fieldErrors.phone ? "auth-phone-error" : "auth-phone-hint"}
                            onChange={(e) => {
                              setPhone(e.target.value);
                              if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                            }}
                            placeholder={t.phonePlaceholder}
                            className="flex-1 min-w-0 h-full px-3 bg-transparent text-[15px] text-[#1C1917] placeholder:text-[#8A8178] focus:outline-none tabular-nums"
                          />
                        </div>
                        {fieldErrors.phone ? (
                          <p id="auth-phone-error" className="mt-1 text-[12.5px] font-medium text-[#C0362C]" role="alert">
                            {fieldErrors.phone}
                          </p>
                        ) : (
                          <p id="auth-phone-hint" className="mt-1 text-[12px] text-[#78716C]">
                            {t.phoneHint}
                          </p>
                        )}
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="auth-password"
                          className="block text-[13px] font-semibold text-[#1C1917]"
                        >
                          {t.passwordLabel} {mode === "signup" && <span className="text-[#C0362C]">*</span>}
                        </label>
                        {mode === "login" && (
                          <Link
                            href={
                              email.trim()
                                ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
                                : "/forgot-password"
                            }
                            className="text-[12.5px] font-semibold text-[#A8532A] hover:underline"
                          >
                            {t.forgotPassword}
                          </Link>
                        )}
                      </div>
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 start-0 w-11 flex items-center justify-center text-[#78716C]"
                        >
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                          </svg>
                        </span>
                        <input
                          id="auth-password"
                          type={showPassword ? "text" : "password"}
                          autoComplete={mode === "login" ? "current-password" : "new-password"}
                          dir="ltr"
                          value={password}
                          aria-invalid={fieldErrors.password ? true : undefined}
                          aria-describedby={
                            fieldErrors.password
                              ? "auth-password-error"
                              : mode === "signup"
                              ? "auth-password-req"
                              : undefined
                          }
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                          }}
                          placeholder="••••••••"
                          className={`w-full h-[46px] ps-11 pe-12 rounded-[12px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#8A8178] focus:bg-white focus:outline-2 focus:outline-[#A8532A] ${
                            fieldErrors.password ? "border-[#C0362C]" : "border-[#E7DFD6]"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? t.hidePassword : t.showPassword}
                          className="absolute inset-y-0 end-0 w-11 inline-flex items-center justify-center text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                        >
                          {showPassword ? (
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                              <line x1="1" y1="1" x2="23" y2="23" />
                            </svg>
                          ) : (
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          )}
                        </button>
                      </div>
                      {fieldErrors.password ? (
                        <p id="auth-password-error" className="mt-1 text-[12.5px] font-medium text-[#C0362C]" role="alert">
                          {fieldErrors.password}
                        </p>
                      ) : mode === "signup" ? (
                        <p
                          id="auth-password-req"
                          className={`mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-medium ${
                            passwordLongEnough ? "text-[#1F7A4D]" : "text-[#78716C]"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 rounded-full inline-flex items-center justify-center ${
                              passwordLongEnough
                                ? "bg-[#1F7A4D] text-white"
                                : "border border-[#C9BFB4]"
                            }`}
                          >
                            {passwordLongEnough && (
                              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            )}
                          </span>
                          <span>{t.passwordReq}</span>
                        </p>
                      ) : null}
                    </div>

                    {info && (
                      <p className="text-[13px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 rounded-[12px]">
                        {info}
                      </p>
                    )}

                    {error && (
                      <div className="space-y-2">
                        <p
                          className="text-[13px] text-[#C0362C] font-medium bg-[#C0362C]/8 px-3.5 py-2.5 rounded-[12px]"
                          role="alert"
                        >
                          {error}
                        </p>
                        {duplicateEmail && (
                          <button
                            type="button"
                            onClick={() => {
                              setMode("login");
                              setDuplicateEmail(false);
                              setError(null);
                              setInfo(null);
                              setShowResend(false);
                              window.requestAnimationFrame(() => {
                                document.getElementById("auth-password")?.focus();
                              });
                            }}
                            className="w-full min-h-[44px] rounded-[12px] border border-[#A8532A]/40 bg-[#FBF3EE] text-[#8B411F] text-[13px] font-semibold hover:bg-[#A8532A]/10 transition-colors cursor-pointer"
                          >
                            {t.signInWithEmail}
                          </button>
                        )}
                        {showResend && (
                          <button
                            type="button"
                            onClick={() => void handleResendConfirmation()}
                            disabled={cooldown > 0 || resending}
                            className="w-full h-[42px] rounded-[12px] border border-[#A8532A]/40 bg-[#FBF8F4] text-[#A8532A] text-[13px] font-semibold disabled:opacity-60 cursor-pointer"
                          >
                            {resending
                              ? t.loading
                              : cooldown > 0
                              ? t.resendCooldown(cooldown)
                              : t.resendBtn}
                          </button>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isBusy}
                      className="w-full h-[50px] rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15.5px] font-semibold shadow-[0_2px_10px_rgba(168,83,42,0.22)] transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {loading
                        ? t.loading
                        : mode === "login"
                        ? t.submitLogin
                        : t.submitSignup}
                    </button>

                    {mode === "signup" && (
                      <p className="text-center text-[11.5px] text-[#78716C] leading-relaxed">
                        {t.termsPrefix}{" "}
                        <Link href="/terms" className="font-medium text-[#57534E] underline underline-offset-2 hover:text-[#1C1917]">
                          {t.termsLink}
                        </Link>{" "}
                        {t.termsAnd}{" "}
                        <Link href="/privacy" className="font-medium text-[#57534E] underline underline-offset-2 hover:text-[#1C1917]">
                          {t.privacyLink}
                        </Link>
                        .
                      </p>
                    )}
                  </form>

                  <div className="relative flex items-center py-0.5">
                    <div className="flex-grow border-t border-[#E7DFD6]" />
                    <span className="mx-3 shrink-0 text-[12px] font-medium uppercase tracking-wider text-[#78716C]">
                      {t.or}
                    </span>
                    <div className="flex-grow border-t border-[#E7DFD6]" />
                  </div>

                  {/* Continue with Google */}
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={isBusy}
                    className="w-full h-[48px] px-4 rounded-[12px] bg-white border border-[#E7DFD6] hover:border-[#1C1917]/25 hover:bg-[#FBF8F4] text-[#1C1917] text-[14.5px] font-semibold inline-flex items-center justify-center gap-3 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>{googleLoading ? t.loading : t.googleBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === "login" ? "signup" : "login");
                      setError(null);
                      setFieldErrors({});
                      setInfo(null);
                      setShowResend(false);
                      setDuplicateEmail(false);
                    }}
                    className="w-full min-h-[40px] inline-flex items-center justify-center text-[13.5px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
                  >
                    {mode === "login" ? t.switchToSignup : t.switchToLogin}
                  </button>
                </>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
