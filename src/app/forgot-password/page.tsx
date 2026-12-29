"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { SealMark } from "@/components/SealMark";
import { mapAuthError } from "@/lib/auth-errors";

export default function ForgotPasswordPage() {
  const { lang } = useLanguage();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("email");
    if (raw) setEmail(raw.trim());
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function sendReset() {
    setError(null);
    setInfo(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(
        lang === "ar"
          ? "اكتب بريد إلكتروني صحيح"
          : "Please enter a valid email address"
      );
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (err) {
        setError(mapAuthError(err.message, lang));
        return;
      }
      if (sent) {
        setInfo(
          lang === "ar"
            ? "تم إعادة إرسال الرابط — راجع صندوق الوارد والـ Spam."
            : "Reset link sent again — check your inbox and spam folder."
        );
      }
      setSent(true);
      setCooldown(60);
    } catch {
      setError(mapAuthError("network", lang));
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendReset();
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#FBF8F4]">
      <header className="max-w-5xl w-full mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5 min-h-[44px]">
          <SealMark className="w-8 h-8 rounded-[10px]" />
          <span className="font-display text-[19px] font-bold text-[#1C1917]">
            {lang === "ar" ? "سيل" : "Seal"}
          </span>
        </Link>
        <LanguageToggle />
      </header>

      <main className="flex-1 flex items-center justify-center p-5">
        <div className="w-full max-w-[420px] bg-white rounded-[24px] p-7 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,.06),0_12px_32px_rgba(28,25,23,.07)] space-y-5">
          <div className="space-y-1">
            <h1 className="font-display text-[22px] font-bold text-[#1C1917]">
              {sent
                ? lang === "ar"
                  ? "راجع بريدك الإلكتروني"
                  : "Check your email"
                : lang === "ar"
                ? "نسيت كلمة السر"
                : "Forgot password"}
            </h1>
            {!sent && (
              <p className="text-[14px] text-[#57534E]">
                {lang === "ar"
                  ? "اكتب إيميلك وهنبعتلك لينك تغيير كلمة السر."
                  : "Enter your email and we’ll send you a password reset link."}
              </p>
            )}
          </div>

          {sent ? (
            <div className="space-y-4">
              <p className="text-[14px] text-[#57534E] leading-relaxed">
                {lang === "ar"
                  ? `بعتنالك لينك تغيير كلمة السر على ${email.trim()}. راجع صندوق الوارد ومجلد الـ Spam.`
                  : `We sent a password reset link to ${email.trim()}. Please check your inbox and spam folder.`}
              </p>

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
                disabled={cooldown > 0 || loading}
                onClick={() => void sendReset()}
                className="w-full min-h-[48px] rounded-[14px] border border-[#A8532A]/40 bg-[#FBF8F4] text-[#8B411F] text-[14px] font-semibold disabled:opacity-60 cursor-pointer"
              >
                {loading
                  ? lang === "ar"
                    ? "لحظة..."
                    : "Sending..."
                  : cooldown > 0
                  ? lang === "ar"
                    ? `إعادة الإرسال بعد ${cooldown} ثانية`
                    : `Resend available in ${cooldown}s`
                  : lang === "ar"
                  ? "إعادة إرسال الرابط"
                  : "Resend link"}
              </button>

              <Link
                href="/login"
                className="w-full min-h-[48px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold inline-flex items-center justify-center transition-colors"
              >
                {lang === "ar" ? "رجوع للدخول" : "Back to sign in"}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
                >
                  {lang === "ar" ? "البريد الإلكتروني" : "Email address"}
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  dir="ltr"
                  value={email}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "forgot-email-error" : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@example.com"
                  className={`w-full h-[48px] px-4 rounded-[14px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#6B6560] focus:outline-2 focus:outline-[#A8532A] ${
                    error ? "border-[#C0362C]" : "border-[#EAE4DC]"
                  }`}
                />
                {error && (
                  <p
                    id="forgot-email-error"
                    className="mt-1.5 text-[13px] text-[#C0362C] font-medium"
                    role="alert"
                  >
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-[50px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold cursor-pointer disabled:opacity-60 transition-colors"
              >
                {loading
                  ? lang === "ar"
                    ? "لحظة..."
                    : "Sending..."
                  : lang === "ar"
                  ? "ابعت لينك التغيير"
                  : "Send reset link"}
              </button>

              <Link
                href="/login"
                className="w-full min-h-[44px] inline-flex items-center justify-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
              >
                {lang === "ar" ? "رجوع للدخول" : "Back to sign in"}
              </Link>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
