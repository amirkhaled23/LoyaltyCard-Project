"use client";

import {
  CustomerCard,
  formatMemberSince,
  type RewardTier,
} from "@/components/CustomerCard";
import { useLanguage } from "@/lib/i18n";

/**
 * The owner's live preview. It renders the very same CustomerCard component the
 * customer sees, so the preview cannot drift from the real card.
 */
export function CardPreview({
  qrSvg,
  shopName,
  logoUrl,
  brandColor,
  rewardTarget,
  rewardLabel,
  rewardTiers,
  stampValueEgp,
  stamps = 3,
  program = "stamps",
  points,
}: {
  qrSvg?: string | null;
  shopName: string;
  logoUrl: string | null;
  brandColor: string;
  rewardTarget: number;
  rewardLabel: string;
  rewardTiers?: RewardTier[];
  stampValueEgp?: number | null;
  stamps?: number;
  /** Which card to preview. The preview follows the mode being edited. */
  program?: "stamps" | "points";
  points?: number;
}) {
  const { lang } = useLanguage();
  const name = shopName.trim() || (lang === "ar" ? "محلك" : "Your shop");
  const isPoints = program === "points";
  const target = isPoints
    ? Math.max(10, Math.min(1000000, Math.round(Number(rewardTarget) || 500)))
    : Math.max(2, Math.min(20, Number(rewardTarget) || 8));
  // A sample balance so the points shape has something to draw.
  const samplePoints = Math.min(
    Math.max(0, Math.round(Number(points ?? target * 0.4))),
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
          brandColor={brandColor}
          memberName={lang === "ar" ? "عميلة تجربة" : "Sample customer"}
          memberSince={formatMemberSince(new Date(), lang)}
          stamps={isPoints ? 0 : Math.min(stamps, target)}
          program={isPoints ? "points" : "stamps"}
          points={isPoints ? samplePoints : 0}
          rewardTarget={target}
          rewardLabel={rewardLabel.trim() || (lang === "ar" ? "قهوة مجانية" : "Free coffee")}
          rewardTiers={rewardTiers}
          stampValueEgp={stampValueEgp}
          qrSvg={qrSvg}
        />
      </div>
      <p className="mt-2 text-center text-[11px] text-[#57534E]">
        {lang === "ar"
          ? "ده نفس الكارت اللي الزبون هيشوفه"
          : "This is exactly what your customer sees"}
      </p>
    </div>
  );
}
