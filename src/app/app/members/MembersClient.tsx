"use client";

import { useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";

interface MemberRow {
  id: string;
  name: string;
  phone: string;
  phone_last4: string;
  stamps: number;
  points: number | null;
  last_visit_at: string | null;
}

export function MembersClient({
  members,
  rewardTarget,
  unit,
}: {
  members: MemberRow[];
  /** The shop's own target for its unit: points on a points card. */
  rewardTarget: number;
  unit: "points" | "stamps";
}) {
  const { lang } = useLanguage();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const filtered = q
    ? members.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.phone.includes(q) ||
          m.phone_last4.includes(q)
      )
    : members;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <input
            type="search"
            aria-label={
              lang === "ar" ? "ابحث عن عميل" : "Search customers"
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === "ar"
                ? "الاسم أو آخر \u2066٤\u2069 أرقام"
                : "Name or last 4 digits"
            }
            className="w-full h-[52px] px-4 rounded-[16px] bg-white border border-[#EAE4DC] text-[16px] placeholder:text-[14px] placeholder:text-[#57534E]"
          />
        </div>
        <a
          href="/api/owner/members/export"
          className="h-[52px] px-4 inline-flex items-center rounded-[16px] bg-white border border-[#EAE4DC] text-[13px] font-semibold text-[#1C1917] whitespace-nowrap"
        >
          {lang === "ar" ? "تصدير CSV" : "Export CSV"}
        </a>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-[20px] p-6 border border-[#EAE4DC] space-y-3">
          {members.length === 0 ? (
            <>
              <p className="text-[15px] text-[#57534E]">
                {lang === "ar"
                  ? "لسه مفيش عملاء. اطبع كود الكاشير عشان أول زبون يسجّل."
                  : "No customers yet. Print your counter QR so regulars can join."}
              </p>
              <Link
                href="/app/qr"
                className="min-h-[44px] px-4 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14px] font-semibold inline-flex items-center transition-colors"
              >
                {lang === "ar" ? "اطبع كود الكاشير" : "Print counter QR"}
              </Link>
            </>
          ) : (
            <>
              <p className="text-[15px] text-[#57534E]">
                {lang === "ar"
                  ? "مفيش عملاء مطابقين للبحث."
                  : "No matching customers."}
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="min-h-[44px] px-4 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13.5px] font-semibold text-[#1C1917] cursor-pointer"
              >
                {lang === "ar" ? "مسح البحث" : "Clear search"}
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-[20px] border border-[#EAE4DC] divide-y divide-[#EAE4DC] overflow-hidden">
          {filtered.map((m) => {
            // The shop's mode decides the unit: a points member's points, not
            // the stamps they happened to collect before the shop switched.
            const balance = unit === "points" ? m.points ?? 0 : m.stamps;
            const pct = Math.min(100, Math.round((balance / rewardTarget) * 100));
            return (
              <Link
                prefetch={false}
                key={m.id}
                href={`/app/members/${m.id}`}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FBF8F4]/70 transition-colors"
              >
                <div>
                  <p className="text-[16px] font-medium text-[#1C1917]">
                    {m.name}
                  </p>
                  <p className="text-[13px] text-[#57534E] tabular-nums" dir="ltr">
                    {m.phone.startsWith("20") && m.phone.length === 12
                      ? `0${m.phone.slice(2)}`
                      : m.phone}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-28 h-2 rounded-full bg-[#EAE4DC] overflow-hidden">
                    <div
                      className="h-full bg-[#A8532A]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span
                    dir={lang === "ar" ? "rtl" : "ltr"}
                    className="text-[13px] font-semibold tabular-nums text-[#1C1917]"
                  >
                    {lang === "ar"
                      ? `${balance} من ${rewardTarget}`
                      : `${balance} / ${rewardTarget}`}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
