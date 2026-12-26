"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { mapAuthError } from "@/lib/auth-errors";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function initRecovery() {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        if (code) {
          const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
          if (exErr && active) {
            setError(mapAuthError(exErr.message, lang));
          }
        }
      } catch {
        if (active) setError(mapAuthError("network", lang));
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
    if (password.length < 8) {
      setError(
        lang === "ar"
          ? "كلمة السر لازم تكون 8 حروف على الأقل"
          : "Password must be at least 8 characters"
      );
      return;
    }
    if (password !== confirm) {
      setError(
        lang === "ar" ? "كلمتين السر مش متطابقين" : "Passwords do not match"
      );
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

  return (
    <main className="min-h-dvh bg-[#FBF8F4] flex items-center justify-center p-5">
      <div className="w-full max-w-[400px] bg-white rounded-[24px] p-7 border border-[#EAE4DC] space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-[22px] font-bold text-[#1C1917]">
            {lang === "ar" ? "كلمة سر جديدة" : "New password"}
          </h1>
          <LanguageToggle />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="block text-[13px] font-medium mb-1.5">
              {lang === "ar" ? "كلمة السر الجديدة" : "New password"}
            </label>
            <input
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-[48px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[15px]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium mb-1.5">
              {lang === "ar" ? "تأكيد كلمة السر" : "Confirm password"}
            </label>
            <input
              type="password"
              dir="ltr"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
              className="w-full h-[48px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[15px]"
            />
          </div>

          {error && (
            <div className="space-y-2">
              <p className="text-[13px] text-[#C0362C] font-medium" role="alert">
                {error}
              </p>
              <Link
                href="/forgot-password"
                className="block text-[13px] font-medium text-[#A8532A] hover:underline"
              >
                {lang === "ar" ? "اطلب رابط جديد" : "Request a new link"}
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || checking}
            className="w-full h-[50px] rounded-[14px] bg-[#A8532A] text-white text-[15px] font-semibold cursor-pointer disabled:opacity-60"
          >
            {checking || loading
              ? lang === "ar"
                ? "لحظة..."
                : "Saving..."
              : lang === "ar"
              ? "حفظ كلمة السر"
              : "Save password"}
          </button>
        </form>
      </div>
    </main>
  );
}
