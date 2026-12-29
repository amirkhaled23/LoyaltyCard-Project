"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";

export interface DueMemberItem {
  id: string;
  name: string;
  daysAway: number;
  hasWalletPass: boolean;
}

export function ComebackDueCard({
  shopName,
  daysThreshold,
  template,
  dueMembers,
}: {
  shopName: string;
  daysThreshold: number;
  template: string | null;
  dueMembers: DueMemberItem[];
}) {
  const { lang } = useLanguage();
  const sample = dueMembers[0];
  const rawTemplate =
    (template || "").trim() ||
    (lang === "ar"
      ? `${sample?.name || "{name}"}، بقالك ${sample?.daysAway ?? daysThreshold} يوم مجيتش ${shopName}. وحشتنا، عدّي علينا قريب!`
      : `Hey ${sample?.name || "{name}"}, it's been ${sample?.daysAway ?? daysThreshold} days since your last visit at ${shopName} — we miss you!`);
  const renderedPreview = rawTemplate
    .replace(/\{name\}/g, sample?.name || (lang === "ar" ? "أحمد" : "Ahmed"))
    .replace(/\{shop\}/g, shopName)
    .replace(/\{days\}/g, String(sample?.daysAway ?? daysThreshold));

  return (
    <section className="bg-white rounded-[20px] border border-[#EAE4DC] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
            {lang === "ar"
              ? `المستحقين لرسالة العودة (${dueMembers.length})`
              : `Due for come-back message (${dueMembers.length})`}
          </h2>
          <p className="text-[12.5px] text-[#57534E] mt-0.5">
            {lang === "ar"
              ? `العملاء اللي مر على آخر زيارة ليهم ${daysThreshold} يوم أو أكتر (وبدون إشعار خلال آخر 45 يوم).`
              : `Customers away ${daysThreshold}+ days (not nudged in the last 45 days).`}
          </p>
        </div>
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#FBF8F4] border border-[#EAE4DC] text-[12px] font-medium text-[#57534E]">
          {lang === "ar" ? `المرسل: ${shopName}` : `From: ${shopName}`}
        </span>
      </div>

      {dueMembers.length === 0 ? (
        <p className="text-[14px] text-[#57534E]">
          {lang === "ar"
            ? `مفيش عملاء غابوا ${daysThreshold} يوم أو أكتر دلوقتي.`
            : `No customers have been away for ${daysThreshold}+ days right now.`}
        </p>
      ) : (
        <>
          <div className="rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC] p-3.5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#57534E]">
              {lang === "ar" ? "معاينة الرسالة" : "Message preview"}
            </p>
            <p className="text-[13.5px] text-[#1C1917] leading-relaxed" dir="auto">
              {renderedPreview}
            </p>
          </div>

          <ul className="divide-y divide-[#F0ECE6] border-t border-[#F0ECE6]">
            {dueMembers.map((m) => (
              <li
                key={m.id}
                className="py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <Link
                    href={`/app/members/${m.id}`}
                    className="text-[15px] font-semibold text-[#1C1917] hover:text-[#A8532A] hover:underline"
                  >
                    {m.name}
                  </Link>
                  <p className="text-[12.5px] text-[#57534E] tabular-nums">
                    {lang === "ar"
                      ? `غايب من ${m.daysAway} يوم`
                      : `${m.daysAway} days away`}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11.5px] font-semibold border ${
                    m.hasWalletPass
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}
                >
                  {m.hasWalletPass
                    ? lang === "ar"
                      ? "جاهز لإشعار المحفظة"
                      : "Wallet pass ready"
                    : lang === "ar"
                    ? "بدون كارت محفظة — استخدم واتساب"
                    : "No wallet pass — use WhatsApp"}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
