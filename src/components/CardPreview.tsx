"use client";

import {
  CustomerCard,
  formatMemberSince,
  type RewardTier,
} from "@/components/CustomerCard";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n";

/**
 * The owner's live preview. It renders the very same CustomerCard component the
 * customer sees, so the preview cannot drift from the real card.
 */
export function CardPreview({
  qrSvg,
  shopName,
  logoUrl,
  logoShape,
  brandColor,
  rewardTarget,
  rewardLabel,
  rewardTiers,
  stampShape,
  stamps = 3,
  program = "stamps",
  points,
}: {
  qrSvg?: string | null;
  shopName: string;
  logoUrl: string | null;
  logoShape?: string | null;
  brandColor: string;
  rewardTarget: number;
  rewardLabel: string;
  rewardTiers?: RewardTier[];
  stampShape?: string;
  stamps?: number;
  /** Which card to preview. The preview follows the mode being edited. */
  program?: "stamps" | "points";
  points?: number;
}) {
  const { lang } = useLanguage();
  // Which moment of the card to show. A new member and a ready reward are the
  // two states that decide whether the card works, and neither is reachable
  // from the owner's own account without earning it.
  const [stage, setStage] = useState<"new" | "almost" | "ready">("almost");
  const name = shopName.trim() || (lang === "ar" ? "محلك" : "Your shop");
  const isPoints = program === "points";
  const target = isPoints
    ? Math.max(10, Math.min(1000000, Math.round(Number(rewardTarget) || 500)))
    : Math.max(2, Math.min(20, Number(rewardTarget) || 8));
  // The balance for the chosen moment: nothing yet, one short, or the reward.
  const stageValue =
    stage === "new" ? 0 : stage === "ready" ? target : Math.max(0, target - 1);
  const samplePoints = Math.min(
    Math.max(0, Math.round(Number(points ?? stageValue))),
    target
  );

  return (
    <div className="w-full max-w-[360px] mx-auto">
      <p className="mb-2 text-center text-[12px] font-semibold text-[#57534E]">
        {lang === "ar" ? "كارت الزبون" : "Your customer card"}
      </p>
      <div className="rounded-[36px] border border-[#EAE4DC] bg-[#F7F3ED] p-3 shadow-[0_8px_24px_rgba(28,25,23,.08)]">
        <CustomerCard
          lang={lang}
          shopName={name}
          logoUrl={logoUrl || null}
          logoShape={logoShape}
          brandColor={brandColor}
          memberName={lang === "ar" ? "عميلة تجربة" : "Sample customer"}
          memberSince={formatMemberSince(new Date(), lang)}
          stamps={isPoints ? 0 : Math.min(stageValue, target)}
          program={isPoints ? "points" : "stamps"}
          points={isPoints ? samplePoints : 0}
          rewardTarget={target}
          rewardLabel={rewardLabel.trim() || (lang === "ar" ? "قهوة مجانية" : "Free coffee")}
          rewardTiers={rewardTiers}
          stampShape={stampShape}
          qrSvg={qrSvg}
        />
      </div>
      <div className="mt-3 flex items-center justify-center gap-1 p-1 rounded-[12px] bg-white border border-[#EAE4DC]">
        {(["new", "almost", "ready"] as const).map((option) => {
          const active = stage === option;
          const label =
            option === "new"
              ? lang === "ar" ? "جديد" : "New"
              : option === "almost"
              ? lang === "ar" ? "قريب" : "Almost"
              : lang === "ar" ? "جاهز" : "Ready";
          return (
            <button
              key={option}
              type="button"
              onClick={() => setStage(option)}
              aria-pressed={active}
              className={`flex-1 h-8 rounded-[9px] text-[12px] font-semibold ${
                active ? "text-white" : "text-[#57534E]"
              }`}
              style={active ? { backgroundColor: brandColor } : undefined}
            >
              {label}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-center text-[11px] text-[#57534E]">
        {lang === "ar"
          ? "ده نفس الكارت اللي الزبون هيشوفه"
          : "This is exactly what your customer sees"}
      </p>
    </div>
  );
}
