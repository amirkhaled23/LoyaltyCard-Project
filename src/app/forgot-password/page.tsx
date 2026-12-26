"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { mapAuthError } from "@/lib/auth-errors";

export default function ForgotPasswordPage() {
  const { lang } = useLanguage();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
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
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (err) {
        setError(mapAuthError(err.message, lang));
        return;
      }
      setSent(true);
    } catch {
      setError(mapAuthError("network", lang));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh bg-[#FBF8F4] flex items-center justify-center p-5">
      <div className="w-full max-w-[400px] bg-white rounded-[24px] p-7 border border-[#EAE4DC] space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-[22px] font-bold text-[#1C1917]">
            {lang === "ar" ? "نسيت كلمة السر" : "Forgot password"}
          </h1>
          <LanguageToggle />
        </div>

        {sent ? (
          <div className="space-y-4">
            <p className="text-[14px] text-[#1C1917]">
              {lang === "ar"
                ? "بعتنالك لينك تغيير كلمة السر على إيميلك."
                : "We sent a password reset link to your email."}
            </p>
            <Link
              href="/login"
              className="w-full h-[48px] rounded-[12px] bg-[#A8532A] text-white text-[15px] font-semibold inline-flex items-center justify-center"
            >
              {lang === "ar" ? "رجوع للدخول" : "Back to sign in"}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label className="block text-[13px] font-medium mb-1.5">
                {lang === "ar" ? "البريد الإلكتروني" : "Email address"}
              </label>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-[48px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[15px]"
              />
            </div>
            {error && (
              <p className="text-[13px] text-[#C0362C] font-medium" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-[50px] rounded-[14px] bg-[#A8532A] text-white text-[15px] font-semibold cursor-pointer disabled:opacity-60"
            >
              {loading
                ? lang === "ar"
                  ? "لحظة..."
                  : "Sending..."
                : lang === "ar"
                ? "ابعت لينك التغيير"
                : "Send reset link"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
