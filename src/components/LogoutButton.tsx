"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n";

export function LogoutButton() {
  const router = useRouter();
  const { lang } = useLanguage();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="min-h-[44px] px-4 inline-flex items-center rounded-[12px] border border-[#EAE4DC] bg-white text-[13px] font-medium text-[#57534E] hover:text-[#C0362C] hover:border-[#C0362C]/30 transition-colors disabled:opacity-60 cursor-pointer"
    >
      {loading
        ? lang === "ar"
          ? "جاري الخروج..."
          : "Signing out..."
        : lang === "ar"
        ? "تسجيل خروج"
        : "Log out"}
    </button>
  );
}
