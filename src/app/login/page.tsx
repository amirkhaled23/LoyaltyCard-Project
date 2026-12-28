"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import {
  isEmailNotConfirmedError,
  mapAuthError,
} from "@/lib/auth-errors";

const copy = {
  en: {
    brand: "Seal Cards",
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
  },
  ar: {
    brand: "سيل كاردز",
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
  },
} as const;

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
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [awaitingConfirm, setAwaitingConfirm] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") === "auth_callback_failed") {
      setError(t.errCallback);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      const supabase = createClient();
      const { error: err } = await supabase.auth.resend({
        type: "signup",
        email: cleanEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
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

  // A plan picked on /pricing arrives as ?plan=monthly or ?plan=yearly. It
  // has to survive sign-in and onboarding, or the owner is asked to choose the
  // same thing twice and /pay opens on the wrong one.
  const [planParam, setPlanParam] = useState<"monthly" | "yearly" | null>(null);
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("plan");
    if (raw === "monthly" || raw === "yearly") setPlanParam(raw);
  }, []);

  async function handleGoogleLogin() {
    setError(null);
    setInfo(null);
    setGoogleLoading(true);
    const supabase = createClient();
    try {
      const { data, error: err } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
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
    setInfo(null);
    setShowResend(false);

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(t.errEmailRequired);
      return;
    }
    if (mode === "signup" && password.length < 8) {
      setError(t.errPasswordMin);
      return;
    }
    if (mode === "login" && password.length === 0) {
      setError(t.errPasswordRequired);
      return;
    }

    setLoading(true);
    const supabase = createClient();

    try {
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
        router.push(planParam ? `/pay?plan=${planParam}` : "/app");
        router.refresh();
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (err) {
          setError(mapAuthError(err.message, lang));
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
    setInfo(null);

    const cleanSlug = shopSlug.trim();
    const cleanPin = staffPin.trim();
    if (!cleanSlug) {
      setError(t.errShopCodeRequired);
      return;
    }
    if (cleanPin.length < 4 || cleanPin.length > 12) {
      setError(t.errPinRequired);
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

  return (
    <div className="min-h-dvh flex flex-col bg-[#FBF8F4]">
      <header className="max-w-5xl w-full mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-[10px] bg-[#A8532A] text-white flex items-center justify-center shadow-[0_2px_8px_rgba(168,83,42,0.25)]">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 20h14" />
              <path d="M7 16h10l-1-5H8z" />
              <path d="M10 11V7a2 2 0 1 1 4 0v4" />
            </svg>
          </span>
          <span className="font-display text-[19px] font-bold text-[#1C1917]">
            {t.brand}
          </span>
        </Link>
        <LanguageToggle />
      </header>

      <main className="flex-1 flex items-center justify-center p-5">
        <div className="w-full max-w-[420px] bg-white rounded-[24px] p-7 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,.06),0_12px_32px_rgba(28,25,23,.07)] space-y-5">
          {/* Owner / Staff Switcher */}
          <div className="grid grid-cols-2 p-1 rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC]">
            <button
              type="button"
              onClick={() => {
                setRole("owner");
                setError(null);
                setInfo(null);
              }}
              className={`h-9 rounded-[10px] text-[13px] font-semibold transition-colors cursor-pointer ${
                role === "owner"
                  ? "bg-white text-[#1C1917] shadow-[0_1px_2px_rgba(28,25,23,0.06)]"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              {t.ownerTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setRole("staff");
                setError(null);
                setInfo(null);
              }}
              className={`h-9 rounded-[10px] text-[13px] font-semibold transition-colors cursor-pointer ${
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
                    onChange={(e) => setShopSlug(e.target.value)}
                    placeholder={t.shopSlugPlaceholder}
                    className="w-full h-[48px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#57534E]/50 focus:outline-2 focus:outline-[#A8532A]"
                  />
                  <p className="mt-1 text-[12px] text-[#57534E]">
                    {t.shopSlugHint}
                  </p>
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
                    onChange={(e) => setStaffPin(e.target.value)}
                    placeholder="••••"
                    className="w-full h-[48px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#57534E]/50 focus:outline-2 focus:outline-[#A8532A]"
                  />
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
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-[48px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#57534E]/50 focus:outline-2 focus:outline-[#A8532A]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
                  >
                    {t.passwordLabel}
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-[48px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#57534E]/50 focus:outline-2 focus:outline-[#A8532A]"
                  />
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
                  setInfo(null);
                  setShowResend(false);
                }}
                className="w-full text-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors pt-1 cursor-pointer"
              >
                {mode === "login" ? t.switchToSignup : t.switchToLogin}
              </button>
              {mode === "login" && (
                <Link
                  href="/forgot-password"
                  className="block w-full text-center text-[13px] font-medium text-[#A8532A] hover:underline"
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
