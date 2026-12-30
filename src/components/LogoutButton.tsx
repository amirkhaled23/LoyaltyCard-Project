"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n";

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { lang } = useLanguage();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    // Loaded on the click, not with the page: the Supabase browser client is the
    // biggest script on the dashboard, and signing out is the only thing the
    // navigation bar needs it for.
    const { createClient } = await import("@/lib/supabase/client");
    const supabase = createClient();
    await Promise.all([
      supabase.auth.signOut(),
      fetch("/api/staff/session", { method: "DELETE" }).catch(() => {}),
    ]);
    router.push("/login");
    router.refresh();
  }

  const label = loading
    ? lang === "ar"
      ? "جاري الخروج..."
      : "Signing out..."
    : lang === "ar"
      ? "تسجيل خروج"
      : "Log out";

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={
        compact
          ? "min-h-[44px] md:min-h-0 md:h-[34px] px-3 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-[10px] md:rounded-[8px] border border-[#EAE4DC] bg-white text-[12.5px] font-medium text-[#57534E] hover:text-[#C0362C] hover:border-[#C0362C]/30 transition-colors disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A8532A]"
          : "min-h-[44px] px-4 inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-[12px] border border-[#EAE4DC] bg-white text-[13px] font-medium text-[#57534E] hover:text-[#C0362C] hover:border-[#C0362C]/30 transition-colors disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A8532A]"
      }
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
      </svg>
      <span>{label}</span>
    </button>
  );
}
