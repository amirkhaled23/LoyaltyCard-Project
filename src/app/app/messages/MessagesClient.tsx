"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { cardLine } from "@/lib/card-messages";
import { isNearReward } from "@/lib/loyalty";

interface MessageMember {
  id: string;
  name: string;
  phone: string;
  stamps: number;
  points: number | null;
  last_visit_at: string | null;
  created_at: string | null;
}

export function MessagesClient({
  members,
  shopName,
  rewardTarget,
  rewardLabel,
  unit,
}: {
  members: MessageMember[];
  shopName: string;
  rewardTarget: number;
  rewardLabel: string;
  /** The shop's own unit: the audience and the copy both follow it. */
  unit: "points" | "stamps";
}) {
  const { lang } = useLanguage();
  const [segment, setSegment] = useState<"all" | "close" | "lapsed">("all");
  const [copied, setCopied] = useState(false);

  const now = Date.now();
  const twentyOneDaysMs = 21 * 24 * 60 * 60 * 1000;

  const filtered = members.filter((m) => {
    // A points member's balance is their points: counting stamps here left the
    // "close to reward" audience empty on every points shop.
    const balance = unit === "points" ? m.points ?? 0 : m.stamps;
    if (segment === "close") return isNearReward(balance, rewardTarget, unit);
    if (segment === "lapsed") {
      const ref = m.last_visit_at ?? m.created_at;
      return ref ? now - new Date(ref).getTime() > twentyOneDaysMs : false;
    }
    return true;
  });

  function buildMessage(m: MessageMember) {
    const balance = unit === "points" ? m.points ?? 0 : m.stamps;
    // The number and its unit come from the card's own dictionary, so a points
    // shop reads "فاضل ٣ نقط" and a stamps shop "فاضل ٣ أختام".
    const left = Math.max(0, rewardTarget - balance);
    const progress = cardLine("collecting", left, unit, "ar");
    if (segment === "close") {
      return `أهلاً يا ${m.name}، ${progress} في ${shopName} وتاخد ${rewardLabel}! مستنيينك 🌟`;
    }
    if (segment === "lapsed") {
      return `وحشتنا يا ${m.name}! بقالك فترة منزلتش ${shopName}. عدّي علينا و${progress} عشان تاخد ${rewardLabel} ☕`;
    }
    return `أهلاً يا ${m.name} من ${shopName}! ${progress}. نورنا قريب!`;
  }

  async function handleCopyAll() {
    const phones = filtered.map((m) =>
      m.phone.startsWith("20") && m.phone.length === 12
        ? `0${m.phone.slice(2)}`
        : m.phone
    );
    await navigator.clipboard.writeText(phones.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
          {lang === "ar" ? "رسائل واتساب مباشرة" : "Direct WhatsApp messages"}
        </h2>
        <p className="text-[13px] text-[#57534E]">
          {lang === "ar"
            ? "افتح محادثة واتساب جاهزة لأي عميل أو انسخ الأرقام كلها."
            : "Open a pre-filled WhatsApp message for any customer or copy all numbers."}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", lang === "ar" ? "الكل" : "All customers"],
              ["close", lang === "ar" ? "قريبين من المكافأة" : "Close to reward"],
              ["lapsed", lang === "ar" ? "غايبين 21+ يوم" : "Away 21+ days"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSegment(key)}
              className={`min-h-[44px] px-4 rounded-[12px] text-[14px] font-medium border transition-colors cursor-pointer ${
                segment === key
                  ? "bg-[#A8532A] text-white border-[#A8532A]"
                  : "bg-white text-[#1C1917] border-[#EAE4DC]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filtered.length > 0 && (
          <button
            type="button"
            onClick={() => void handleCopyAll()}
            className="min-h-[44px] px-4 rounded-[12px] bg-white border border-[#EAE4DC] text-[13px] font-semibold text-[#1C1917] cursor-pointer"
          >
            {copied
              ? lang === "ar"
                ? "تم النسخ ✓"
                : "Copied ✓"
              : lang === "ar"
              ? "نسخ كل الأرقام"
              : "Copy all numbers"}
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-[20px] p-6 border border-[#EAE4DC] text-[15px] text-[#57534E]">
          {lang === "ar"
            ? "مفيش عملاء في الفئة دي دلوقتي."
            : "No customers in this group right now."}
        </div>
      ) : (
        <div className="bg-white rounded-[20px] border border-[#EAE4DC] divide-y divide-[#EAE4DC] overflow-hidden">
          {filtered.map((m) => {
            const waPhone = m.phone.replace(/\D/g, "");
            const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
              buildMessage(m)
            )}`;
            const displayPhone =
              m.phone.startsWith("20") && m.phone.length === 12
                ? `0${m.phone.slice(2)}`
                : m.phone;
            return (
              <div
                key={m.id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-[16px] font-medium text-[#1C1917]">{m.name}</p>
                  <p className="text-[13px] text-[#57534E] tabular-nums" dir="ltr">
                    {displayPhone}
                  </p>
                </div>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 rounded-[10px] bg-[#25D366] text-white text-[13px] font-semibold inline-flex items-center shrink-0"
                >
                  {lang === "ar" ? "إرسال واتساب" : "WhatsApp"}
                </a>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
