"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { SealMark } from "@/components/SealMark";
import { PLANS } from "@/lib/plans";
import {
  isEmailNotConfirmedError,
  mapAuthError,
} from "@/lib/auth-errors";

const copy = {
  en: {
    brand: "Seal",
    ownerTab: "Owner",
    staffTab: "Staff",
    loginTitle: "Shop owner sign in",
    signupTitle: "Create your shop account",
    staffTitle: "Staff sign in",
    staffSubtitle: "Enter your shop code and staff PIN to open the stamp counter.",
    shopSlugLabel: "Shop code (slug)",
    shopSlugPlaceholder: "e.g. nakhla-cafe",
    shopSlugHint: "Ask the shop owner — it is the shop code they gave you",
    staffPinLabel: "Staff PIN",
    staffSubmit: "Open staff page",
    subtitle: "Manage your digital loyalty card and customers.",
    googleBtn: "Continue with Google",
    or: "or",
    emailLabel: "Email address",
    passwordLabel: "Password",
    submitLogin: "Sign in",
    submitSignup: "Create account",
    loading: "Please wait...",
    switchToSignup: "New here? Create an account",
    switchToLogin: "Already have an account? Sign in",
    forgotPassword: "Forgot password?",
    confirmTitle: "Check your email",
    confirmDesc: (email: string) =>
      `We sent a confirmation link to ${email}. Open it to activate your account and sign in.`,
    resendBtn: "Resend confirmation email",
    resendCooldown: (sec: number) => `Resend available in ${sec}s`,
    resendSent: "Confirmation email sent. Please check your inbox and spam folder.",
    errEmailRequired: "Please enter a valid email address",
    errPasswordMin: "Password must be at least 8 characters",
    errPasswordRequired: "Please enter your password",
    errShopCodeRequired: "Please enter the shop code first",
    errPinRequired: "Staff PIN must be 4 to 12 digits",
    errStaffInvalid: "Invalid shop code or staff PIN",
    errNetwork: "Network error, please try again",
    errCallback: "Could not complete sign-in. Please try again.",
    selectedPlanLabel: "Selected plan",
    changePlan: "Change plan",
    signInWithEmail: "Sign in with this email",
    sessionExpiredNotice: "Your session expired. Sign in again to continue.",
  },
  ar: {
    brand: "سيل",
    ownerTab: "صاحب المحل",
    staffTab: "الموظف",
    loginTitle: "دخول صاحب المحل",
    signupTitle: "إنشاء حساب جديد",
    staffTitle: "دخول الموظف",
    staffSubtitle: "اكتب كود المحل وكود الموظف (PIN) لفتح صفحة الأختام.",
    shopSlugLabel: "كود المحل",
    shopSlugPlaceholder: "مثال: nakhla-cafe",
    shopSlugHint: "خده من صاحب المحل — هو كود المحل اللي بيدخله الموظفين",
    staffPinLabel: "كود الموظف (PIN)",
    staffSubmit: "فتح صفحة الموظف",
    subtitle: "أدر كارت الولاء وعملاء محلك من مكان واحد.",
    googleBtn: "المتابعة باستخدام Google",
    or: "أو",
    emailLabel: "البريد الإلكتروني",
    passwordLabel: "كلمة السر",
    submitLogin: "دخول",
    submitSignup: "إنشاء حساب",
    loading: "لحظة...",
    switchToSignup: "مستخدم جديد؟ أنشئ حسابًا",
    switchToLogin: "عندك حساب بالفعل؟ سجل دخول",
    forgotPassword: "نسيت كلمة السر؟",
    confirmTitle: "راجع بريدك الإلكتروني",
    confirmDesc: (email: string) =>
      `بعتنالك رسالة تأكيد على ${email}. افتح الرابط اللي جواها عشان تفعّل حسابك وتدخل على لوحة التحكم.`,
    resendBtn: "إعادة إرسال رسالة التأكيد",
    resendCooldown: (sec: number) => `يمكنك إعادة الإرسال بعد ${sec} ثانية`,
    resendSent: "تم إرسال رسالة التأكيد — راجع صندوق الوارد والـ Spam.",
    errEmailRequired: "اكتب بريد إلكتروني صحيح",
    errPasswordMin: "كلمة السر لازم تكون 8 حروف على الأقل",
    errPasswordRequired: "اكتب كلمة السر",
    errShopCodeRequired: "اكتب كود المحل الأول",
    errPinRequired: "كود الموظف لازم يكون من 4 إلى 12 رقم",
    errStaffInvalid: "بيانات الدخول غير صحيحة",
    errNetwork: "في مشكلة في الإنترنت، جرّب تاني",
    errCallback: "تعذّر إكمال تسجيل الدخول — جرّب تاني",
    selectedPlanLabel: "الباقة المختارة",
    changePlan: "غيّر الباقة",
    signInWithEmail: "سجّل دخول بالإيميل ده",
    sessionExpiredNotice: "جلستك انتهت. سجّل دخول تاني عشان تكمل.",
  },
} as const;

function sanitizeNext(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return null;
  }
  return raw;
}

export default function LoginPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];

  const [role, setRole] = useState<"owner" | "staff">("owner");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopSlug, setShopSlug] = useState("");
  const [staffPin, setStaffPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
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
  // A plan picked on /pricing arrives as ?plan=monthly or ?plan=yearly. It
  // has to survive sign-in and onboarding, or the owner is asked to choose the
  // same thing twice and /pay opens on the wrong one.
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

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFieldErrors({ email: t.errEmailRequired });
      return;
    }
    if (mode === "signup" && password.length < 8) {
      setFieldErrors({ password: t.errPasswordMin });
      return;
    }
    if (mode === "login" && password.length === 0) {
      setFieldErrors({ password: t.errPasswordRequired });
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
        const { data, error: err } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: authCallbackUrl("signup"),
          },
        });
        if (err) {
          if (/already registered|already been registered|already exists|email address is already/i.test(err.message)) {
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
        if (res.status === 429) {
          setError(
            lang === "ar"
              ? "محاولات كتير — استنى 10 دقايق وجرّب تاني"
              : "Too many attempts — please wait 10 minutes and try again"
          );
        } else {
          setError(t.errStaffInvalid);
        }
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

  return (
    <div className="min-h-dvh flex flex-col bg-[#FBF8F4]">
      <header className="max-w-5xl w-full mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <SealMark className="w-8 h-8 rounded-[10px]" />
          <span className="font-display text-[19px] font-bold text-[#1C1917]">
            {t.brand}
          </span>
        </Link>
        <LanguageToggle />
      </header>

      <main className="flex-1 flex items-center justify-center p-5">
        <div className="w-full max-w-[420px] bg-white rounded-[24px] p-7 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,.06),0_12px_32px_rgba(28,25,23,.07)] space-y-5">
          {/* Owner / Staff Switcher */}
          <div className="grid grid-cols-2 p-1 rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC]" role="tablist" aria-label={lang === "ar" ? "نوع الحساب" : "Account type"}>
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
              className={`h-11 rounded-[10px] text-[13px] font-semibold transition-colors cursor-pointer ${
                role === "owner"
                  ? "bg-white text-[#1C1917] shadow-[0_1px_2px_rgba(28,25,23,0.06)]"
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
              className={`h-11 rounded-[10px] text-[13px] font-semibold transition-colors cursor-pointer ${
                role === "staff"
                  ? "bg-white text-[#1C1917] shadow-[0_1px_2px_rgba(28,25,23,0.06)]"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              {t.staffTab}
            </button>
          </div>

          {role === "staff" ? (
            <>
              <div className="space-y-1">
                <h1 className="font-display text-[24px] font-bold text-[#1C1917]">
                  {t.staffTitle}
                </h1>
                <p className="text-[14px] text-[#57534E]">{t.staffSubtitle}</p>
              </div>

              <form onSubmit={handleStaffSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="staff-slug"
                    className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
                  >
                    {t.shopSlugLabel}
                  </label>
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
                    className={`w-full h-[48px] px-4 rounded-[14px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#57534E] focus:outline-2 focus:outline-[#A8532A] ${
                      fieldErrors.slug ? "border-[#C0362C]" : "border-[#EAE4DC]"
                    }`}
                  />
                  {fieldErrors.slug ? (
                    <p id="staff-slug-error" className="mt-1.5 text-[13px] font-medium text-[#C0362C]" role="alert">
                      {fieldErrors.slug}
                    </p>
                  ) : (
                    <p id="staff-slug-hint" className="mt-1 text-[12px] text-[#57534E]">
                      {t.shopSlugHint}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="staff-pin"
                    className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
                  >
                    {t.staffPinLabel}
                  </label>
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
                    className={`w-full h-[48px] px-4 rounded-[14px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#57534E] focus:outline-2 focus:outline-[#A8532A] ${
                      fieldErrors.pin ? "border-[#C0362C]" : "border-[#EAE4DC]"
                    }`}
                  />
                  {fieldErrors.pin && (
                    <p id="staff-pin-error" className="mt-1.5 text-[13px] font-medium text-[#C0362C]" role="alert">
                      {fieldErrors.pin}
                    </p>
                  )}
                </div>

                {error && (
                  <p
                    className="text-[13px] text-[#C0362C] font-medium bg-[#C0362C]/8 px-3 py-2 rounded-[10px]"
                    role="alert"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isBusy}
                  className="w-full h-[52px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[16px] font-semibold shadow-[0_2px_10px_rgba(168,83,42,0.22)] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loading ? t.loading : t.staffSubmit}
                </button>
              </form>
            </>
          ) : awaitingConfirm ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <h1 className="font-display text-[22px] font-bold text-[#1C1917]">
                  {t.confirmTitle}
                </h1>
                <p className="text-[14px] text-[#57534E] leading-relaxed">
                  {t.confirmDesc(email.trim())}
                </p>
              </div>

              {info && (
                <p className="text-[13px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-[10px]">
                  {info}
                </p>
              )}

              {error && (
                <p
                  className="text-[13px] text-[#C0362C] font-medium bg-[#C0362C]/8 px-3 py-2 rounded-[10px]"
                  role="alert"
                >
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={() => void handleResendConfirmation()}
                disabled={cooldown > 0 || resending}
                className="w-full h-[48px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14px] font-semibold disabled:opacity-60 cursor-pointer"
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
                className="w-full text-center text-[13px] font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                {t.switchToLogin}
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <h1 className="font-display text-[24px] font-bold text-[#1C1917]">
                  {mode === "login" ? t.loginTitle : t.signupTitle}
                </h1>
                <p className="text-[14px] text-[#57534E]">{t.subtitle}</p>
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
                <div className="flex items-center justify-between gap-2 rounded-[14px] border border-[#A8532A]/25 bg-[#A8532A]/6 px-3.5 py-2.5 text-[13px]">
                  <div className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#8B411F]">
                      {t.selectedPlanLabel}
                    </span>
                    <span className="font-semibold text-[#1C1917] tabular-nums">
                      {lang === "ar" ? selectedPlanSpec.nameAr : selectedPlanSpec.nameEn}
                      {" · "}
                      {selectedPlanSpec.priceEgp === 0
                        ? lang === "ar"
                          ? "14 يوم مجانًا"
                          : "14 days free"
                        : `${selectedPlanSpec.priceEgp} ${lang === "ar" ? "ج.م" : "EGP"}`}
                    </span>
                  </div>
                  <Link
                    href="/pricing"
                    className="shrink-0 min-h-[44px] inline-flex items-center px-2 font-semibold text-[#8B411F] hover:underline"
                  >
                    {t.changePlan}
                  </Link>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
                  >
                    {t.emailLabel}
                  </label>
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
                    placeholder="you@example.com"
                    className={`w-full h-[48px] px-4 rounded-[14px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#57534E] focus:outline-2 focus:outline-[#A8532A] ${
                      fieldErrors.email ? "border-[#C0362C]" : "border-[#EAE4DC]"
                    }`}
                  />
                  {fieldErrors.email && (
                    <p id="auth-email-error" className="mt-1.5 text-[13px] font-medium text-[#C0362C]" role="alert">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
                  >
                    {t.passwordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                      dir="ltr"
                      value={password}
                      aria-invalid={fieldErrors.password ? true : undefined}
                      aria-describedby={fieldErrors.password ? "auth-password-error" : undefined}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                      }}
                      placeholder="••••••••"
                      className={`w-full h-[48px] ps-4 pe-12 rounded-[14px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#57534E] focus:outline-2 focus:outline-[#A8532A] ${
                        fieldErrors.password ? "border-[#C0362C]" : "border-[#EAE4DC]"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword
                          ? lang === "ar" ? "إخفاء كلمة السر" : "Hide password"
                          : lang === "ar" ? "إظهار كلمة السر" : "Show password"
                      }
                      className="absolute inset-y-0 end-0 w-11 h-12 inline-flex items-center justify-center text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                    >
                      {showPassword ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p id="auth-password-error" className="mt-1.5 text-[13px] font-medium text-[#C0362C]" role="alert">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                {info && (
                  <p className="text-[13px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-[10px]">
                    {info}
                  </p>
                )}

                {error && (
                  <div className="space-y-2">
                    <p
                      className="text-[13px] text-[#C0362C] font-medium bg-[#C0362C]/8 px-3 py-2 rounded-[10px]"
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
                        className="w-full min-h-[44px] rounded-[12px] border border-[#A8532A]/40 bg-[#FBF8F4] text-[#8B411F] text-[13px] font-semibold hover:bg-[#A8532A]/10 transition-colors cursor-pointer"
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
                  className="w-full h-[52px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[16px] font-semibold shadow-[0_2px_10px_rgba(168,83,42,0.22)] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loading
                    ? t.loading
                    : mode === "login"
                    ? t.submitLogin
                    : t.submitSignup}
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#EAE4DC]" />
                <span className="mx-3 shrink-0 text-[12px] font-medium uppercase tracking-wider text-[#57534E]">
                  {t.or}
                </span>
                <div className="flex-grow border-t border-[#EAE4DC]" />
              </div>

              {/* Continue with Google */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isBusy}
                className="w-full h-[50px] px-4 rounded-[14px] bg-white border border-[#EAE4DC] hover:border-[#1C1917]/25 hover:bg-[#FBF8F4]/60 text-[#1C1917] text-[15px] font-semibold inline-flex items-center justify-center gap-3 transition-colors disabled:opacity-60 cursor-pointer"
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
                className="w-full min-h-[44px] inline-flex items-center justify-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
              >
                {mode === "login" ? t.switchToSignup : t.switchToLogin}
              </button>
              {mode === "login" && (
                <Link
                  href={
                    email.trim()
                      ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
                      : "/forgot-password"
                  }
                  className="w-full min-h-[44px] inline-flex items-center justify-center text-[13px] font-medium text-[#8B411F] hover:underline"
                >
                  {t.forgotPassword}
                </Link>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
