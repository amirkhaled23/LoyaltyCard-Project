"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { cardLine } from "@/lib/card-messages";
import { isNearReward } from "@/lib/loyalty";
import { cleanWhatsappDigits } from "@/lib/shop-extras";

interface MessageMember {
  id: string;
  name: string;
  phone: string;
  stamps: number;
  points: number | null;
  last_visit_at: string | null;
  created_at: string | null;
  card_token?: string | null;
}

type SegmentKey = "all" | "ready" | "close" | "lapsed";
type TemplateKey = "close" | "lapsed" | "ready" | "card";

const TEMPLATES: Record<TemplateKey, { labelAr: string; labelEn: string; text: string }> = {
  close: {
    labelAr: "قربت على المكافأة 🔥",
    labelEn: "Close to reward 🔥",
    text: "أهلاً {name}! 👋 باقيلك {left} بس وتاخد {reward} في {shop} 🎉 افتح كارتك من هنا: {card}",
  },
  lapsed: {
    labelAr: "وحشتنا ☕",
    labelEn: "We miss you ☕",
    text: "أهلاً {name}، وحشتنا في {shop}! ☕ مستنيينك تنورنا تاني وكارتك لسه شغال ومكافأتك مستنياك 🎁 {card}",
  },
  ready: {
    labelAr: "مكافأتك جاهزة 🎉",
    labelEn: "Reward ready 🎉",
    text: "مبروك يا {name}! 🎉 مكافأتك ({reward}) جاهزة في {shop} — ورّي الكارت للكاشير واستلمها فورًا: {card}",
  },
  card: {
    labelAr: "لينك كارتك 📱",
    labelEn: "Your card link 📱",
    text: "أهلاً {name}! ده لينك كارت الولاء بتاعك في {shop}، احفظه عندك عشان تفتحه في ثانية في أي زيارة: {card}",
  },
};

async function copyTextReliable(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback.
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function MessagesClient({
  members,
  shopName,
  rewardTarget,
  rewardLabel,
  unit,
  siteUrl = "https://seal-eg.vercel.app",
}: {
  members: MessageMember[];
  shopName: string;
  rewardTarget: number;
  rewardLabel: string;
  /** The shop's own unit: the audience and the copy both follow it. */
  unit: "points" | "stamps";
  siteUrl?: string;
}) {
  const { lang } = useLanguage();
  const [segment, setSegment] = useState<SegmentKey>("all");
  const [templateKey, setTemplateKey] = useState<TemplateKey>("card");
  const [templateText, setTemplateText] = useState(TEMPLATES.card.text);
  const [customEdited, setCustomEdited] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);
  const copyAllTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyCardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyAllTimerRef.current) clearTimeout(copyAllTimerRef.current);
      if (copyCardTimerRef.current) clearTimeout(copyCardTimerRef.current);
    };
  }, []);

  const now = Date.now();
  const twentyOneDaysMs = 21 * 24 * 60 * 60 * 1000;
  const baseUrl = siteUrl.replace(/\/+$/, "");

  const filtered = members.filter((m) => {
    const balance = unit === "points" ? m.points ?? 0 : m.stamps;
    if (segment === "ready") return balance >= rewardTarget;
    if (segment === "close") return balance < rewardTarget && isNearReward(balance, rewardTarget, unit);
    if (segment === "lapsed") {
      const ref = m.last_visit_at ?? m.created_at;
      return ref ? now - new Date(ref).getTime() > twentyOneDaysMs : false;
    }
    return true;
  });

  function selectSegment(next: SegmentKey) {
    setSegment(next);
    if (!customEdited) {
      const matched: TemplateKey =
        next === "ready" || next === "close" || next === "lapsed" ? next : "card";
      setTemplateKey(matched);
      setTemplateText(TEMPLATES[matched].text);
    }
  }

  function selectTemplate(next: TemplateKey) {
    setTemplateKey(next);
    setTemplateText(TEMPLATES[next].text);
    setCustomEdited(false);
  }

  function cardUrlFor(m: MessageMember): string {
    return m.card_token ? `${baseUrl}/c/${m.card_token}` : baseUrl;
  }

  function buildMessage(m: MessageMember) {
    const balance = unit === "points" ? m.points ?? 0 : m.stamps;
    const left = Math.max(0, rewardTarget - balance);
    const leftText =
      left === 0
        ? cardLine("ready", 0, unit, "ar")
        : unit === "points"
          ? `${left} نقطة`
          : left === 1
            ? "ختم واحد"
            : left === 2
              ? "ختمين"
              : `${left} أختام`;
    const cardLink = cardUrlFor(m);
    return templateText
      .replace(/\{name\}/g, m.name || "")
      .replace(/\{shop\}/g, shopName)
      .replace(/\{reward\}/g, rewardLabel)
      .replace(/\{left\}/g, leftText)
      .replace(/\{card\}/g, cardLink)
      .trim();
  }

  async function handleCopyAll() {
    const phones = filtered.map((m) =>
      m.phone.startsWith("20") && m.phone.length === 12
        ? `0${m.phone.slice(2)}`
        : m.phone
    );
    const ok = await copyTextReliable(phones.join("\n"));
    if (!ok) return;
    setCopied(true);
    if (copyAllTimerRef.current) clearTimeout(copyAllTimerRef.current);
    copyAllTimerRef.current = setTimeout(() => setCopied(false), 2000);
  }

  async function handleCopyCard(m: MessageMember) {
    const ok = await copyTextReliable(cardUrlFor(m));
    if (!ok) return;
    setCopiedCardId(m.id);
    if (copyCardTimerRef.current) clearTimeout(copyCardTimerRef.current);
    copyCardTimerRef.current = setTimeout(() => setCopiedCardId(null), 2000);
  }

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
          {lang === "ar"
            ? "رسائل واتساب جاهزة للسوق المصري 💬"
            : "Practical WhatsApp outreach (Egypt) 💬"}
        </h2>
        <p className="text-[13px] text-[#57534E]">
          {lang === "ar"
            ? "بيفتح محادثة واتساب بالنص جاهز، وإنت اللي بتضغط إرسال بنفسك — مش بيتبعت تلقائي ومش بيتحسب ضمن الإشعارات المرسلة."
            : "Opens a WhatsApp chat with the message prefilled — you press Send yourself. It is never sent automatically or counted as delivered."}
        </p>
      </div>

      {/* Segment Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", lang === "ar" ? "الكل" : "All"],
              ["ready", lang === "ar" ? "مكافأتهم جاهزة 🎉" : "Reward ready 🎉"],
              ["close", lang === "ar" ? "قريبين من المكافأة" : "Close to reward"],
              ["lapsed", lang === "ar" ? "غايبين 21+ يوم" : "Away 21+ days"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => selectSegment(key)}
              className={`min-h-[44px] px-4 rounded-[12px] text-[13.5px] font-medium border transition-colors cursor-pointer ${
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
            className={`min-h-[44px] px-4 rounded-[12px] border text-[13px] font-semibold cursor-pointer transition-colors ${
              copied
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-white border-[#EAE4DC] text-[#1C1917]"
            }`}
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

      {/* Template Picker & Editor */}
      <div className="bg-white rounded-[18px] border border-[#EAE4DC] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[12px] font-semibold text-[#57534E] me-1">
            {lang === "ar" ? "قالب الرسالة:" : "Template:"}
          </span>
          {(Object.keys(TEMPLATES) as TemplateKey[]).map((k) => {
            const active = templateKey === k && !customEdited;
            return (
              <button
                key={k}
                type="button"
                onClick={() => selectTemplate(k)}
                className={`min-h-[36px] px-3 rounded-[10px] text-[12px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1C1917] text-white border-[#1C1917]"
                    : "bg-[#FBF8F4] text-[#1C1917] border-[#EAE4DC]"
                }`}
              >
                {lang === "ar" ? TEMPLATES[k].labelAr : TEMPLATES[k].labelEn}
              </button>
            );
          })}
        </div>
        <textarea
          rows={2}
          dir="auto"
          value={templateText}
          onChange={(e) => {
            setTemplateText(e.target.value);
            setCustomEdited(true);
          }}
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13.5px] leading-relaxed resize-y"
        />
        <p className="text-[11.5px] text-[#57534E]">
          {lang === "ar"
            ? "متغيرات جاهزة: {name} الاسم · {shop} اسم المحل · {reward} المكافأة · {left} المتبقي · {card} لينك كارت العميل"
            : "Placeholders: {name} · {shop} · {reward} · {left} · {card} direct card link"}
        </p>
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
            const balance = unit === "points" ? m.points ?? 0 : m.stamps;
            const waPhone = cleanWhatsappDigits(m.phone) || m.phone.replace(/\D/g, "");
            const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
              buildMessage(m)
            )}`;
            const displayPhone =
              m.phone.startsWith("20") && m.phone.length === 12
                ? `0${m.phone.slice(2)}`
                : m.phone;
            const ready = balance >= rewardTarget;
            const isCopied = copiedCardId === m.id;
            return (
              <div
                key={m.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[15.5px] font-semibold text-[#1C1917] truncate">
                      {m.name}
                    </p>
                    <span
                      dir="ltr"
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                        ready
                          ? "bg-[#1F7A4D]/12 text-[#175B3A]"
                          : "bg-[#F5F2EE] text-[#57534E]"
                      }`}
                    >
                      {balance} / {rewardTarget}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[#57534E] tabular-nums" dir="ltr">
                    {displayPhone}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {m.card_token && (
                    <button
                      type="button"
                      onClick={() => void handleCopyCard(m)}
                      className={`min-h-[42px] px-3 rounded-[10px] border text-[12.5px] font-semibold cursor-pointer transition-colors ${
                        isCopied
                          ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                          : "bg-[#FBF8F4] border-[#EAE4DC] text-[#1C1917]"
                      }`}
                    >
                      {isCopied
                        ? lang === "ar"
                          ? "تم النسخ ✓"
                          : "Copied"
                        : lang === "ar"
                          ? "نسخ الكارت"
                          : "Copy card"}
                    </button>
                  )}
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-4 rounded-[10px] bg-[#1F7A4D] hover:bg-[#19653F] text-white text-[13px] font-semibold inline-flex items-center shrink-0 transition-colors"
                  >
                    {lang === "ar" ? "افتح في واتساب" : "Open in WhatsApp"}
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
