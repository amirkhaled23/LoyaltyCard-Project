"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { SealMark } from "@/components/SealMark";
import { mapAuthError } from "@/lib/auth-errors";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [checking, setChecking] = useState(true);
  const [linkInvalid, setLinkInvalid] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    password?: string;
    confirm?: string;
  }>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function initRecovery() {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const hashRaw = window.location.hash.startsWith("#")
          ? window.location.hash.slice(1)
          : window.location.hash;
        const hashParams = new URLSearchParams(hashRaw);

        const errParam =
          searchParams.get("error_description") ||
          hashParams.get("error_description") ||
          searchParams.get("error_code") ||
          hashParams.get("error_code") ||
          searchParams.get("error") ||
          hashParams.get("error");

        if (errParam) {
          if (active) {
            setLinkInvalid(true);
            setLinkError(mapAuthError(errParam.replace(/\+/g, " "), lang));
          }
          return;
        }

        const code = searchParams.get("code");
        if (code) {
          const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
          if (exErr) {
            if (active) {
              setLinkInvalid(true);
              setLinkError(mapAuthError(exErr.message, lang));
            }
            return;
          }
          return;
        }

        const hasHashToken = hashParams.has("access_token");
        if (hasHashToken) {
          return;
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session && active) {
          setLinkInvalid(true);
          setLinkError(
            lang === "ar"
              ? "الرابط ده غير صالح أو انتهت صلاحيته — اطلب رابط جديد لتغيير كلمة السر."
              : "This reset link is invalid or has expired. Request a new link to reset your password."
          );
        }
      } catch {
        if (active) {
          setLinkInvalid(true);
          setLinkError(mapAuthError("network", lang));
        }
      } finally {
        if (active) setChecking(false);
      }
    }

    void initRecovery();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    if (password.length < 8) {
      setFieldErrors({
        password:
          lang === "ar"
            ? "كلمة السر لازم تكون 8 حروف على الأقل"
            : "Password must be at least 8 characters",
      });
      return;
    }
    if (password !== confirm) {
      setFieldErrors({
        confirm:
          lang === "ar" ? "كلمتين السر مش متطابقين" : "Passwords do not match",
      });
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(mapAuthError(err.message, lang));
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError(mapAuthError("network", lang));
    } finally {
      setLoading(false);
    }
  }

  const eyeIcon = (visible: boolean) =>
    visible ? (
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
    );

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
              {linkInvalid && !checking
                ? lang === "ar"
                  ? "الرابط انتهت صلاحيته"
                  : "Reset link expired"
                : lang === "ar"
                ? "كلمة سر جديدة"
                : "New password"}
            </h1>
          </div>

          {checking ? (
            <p className="text-[14px] text-[#57534E]">
              {lang === "ar" ? "بنتأكد من الرابط..." : "Verifying your reset link..."}
            </p>
          ) : linkInvalid ? (
            <div className="space-y-4">
              <p
                role="alert"
                className="text-[13.5px] font-medium text-[#C0362C] bg-[#C0362C]/8 px-3.5 py-3 rounded-[12px] leading-relaxed"
              >
                {linkError ||
                  (lang === "ar"
                    ? "الرابط انتهت صلاحيته — اطلب رابط جديد."
                    : "This link has expired — please request a new one.")}
              </p>
              <Link
                href="/forgot-password"
                className="w-full min-h-[48px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold inline-flex items-center justify-center transition-colors"
              >
                {lang === "ar" ? "اطلب رابط جديد" : "Request a new link"}
              </Link>
              <Link
                href="/login"
                className="w-full min-h-[44px] inline-flex items-center justify-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
              >
                {lang === "ar" ? "رجوع للدخول" : "Back to sign in"}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="reset-password"
                  className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
                >
                  {lang === "ar" ? "كلمة السر الجديدة" : "New password"}
                </label>
                <div className="relative">
                  <input
                    id="reset-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    dir="ltr"
                    value={password}
                    aria-invalid={fieldErrors.password ? true : undefined}
                    aria-describedby={
                      fieldErrors.password ? "reset-password-error" : undefined
                    }
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((p) => ({ ...p, password: undefined }));
                      }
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
                        ? lang === "ar"
                          ? "إخفاء كلمة السر"
                          : "Hide password"
                        : lang === "ar"
                        ? "إظهار كلمة السر"
                        : "Show password"
                    }
                    className="absolute inset-y-0 end-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                  >
                    {eyeIcon(showPassword)}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p
                    id="reset-password-error"
                    className="mt-1.5 text-[13px] font-medium text-[#C0362C]"
                    role="alert"
                  >
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reset-confirm"
                  className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
                >
                  {lang === "ar" ? "تأكيد كلمة السر" : "Confirm password"}
                </label>
                <div className="relative">
                  <input
                    id="reset-confirm"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    dir="ltr"
                    value={confirm}
                    aria-invalid={fieldErrors.confirm ? true : undefined}
                    aria-describedby={
                      fieldErrors.confirm ? "reset-confirm-error" : undefined
                    }
                    onChange={(e) => {
                      setConfirm(e.target.value);
                      if (fieldErrors.confirm) {
                        setFieldErrors((p) => ({ ...p, confirm: undefined }));
                      }
                    }}
                    placeholder="••••••••"
                    className={`w-full h-[48px] ps-4 pe-12 rounded-[14px] border bg-[#FBF8F4] text-[15px] text-[#1C1917] placeholder:text-[#57534E] focus:outline-2 focus:outline-[#A8532A] ${
                      fieldErrors.confirm ? "border-[#C0362C]" : "border-[#EAE4DC]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={
                      showConfirm
                        ? lang === "ar"
                          ? "إخفاء كلمة السر"
                          : "Hide password"
                        : lang === "ar"
                        ? "إظهار كلمة السر"
                        : "Show password"
                    }
                    className="absolute inset-y-0 end-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                  >
                    {eyeIcon(showConfirm)}
                  </button>
                </div>
                {fieldErrors.confirm && (
                  <p
                    id="reset-confirm-error"
                    className="mt-1.5 text-[13px] font-medium text-[#C0362C]"
                    role="alert"
                  >
                    {fieldErrors.confirm}
                  </p>
                )}
              </div>

              {error && (
                <div className="space-y-2">
                  <p
                    className="text-[13px] text-[#C0362C] font-medium bg-[#C0362C]/8 px-3 py-2 rounded-[10px]"
                    role="alert"
                  >
                    {error}
                  </p>
                  <Link
                    href="/forgot-password"
                    className="inline-flex min-h-[44px] items-center text-[13px] font-medium text-[#8B411F] hover:underline"
                  >
                    {lang === "ar" ? "اطلب رابط جديد" : "Request a new link"}
                  </Link>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-[50px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold cursor-pointer disabled:opacity-60 transition-colors"
              >
                {loading
                  ? lang === "ar"
                    ? "لحظة..."
                    : "Saving..."
                  : lang === "ar"
                  ? "حفظ كلمة السر"
                  : "Save password"}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
