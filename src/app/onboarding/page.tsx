"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { BrandColorPicker } from "@/components/BrandColorPicker";
import { CardPreview } from "@/components/CardPreview";

const copy = {
  en: {
    title: "Set up your shop in 1 minute",
    shopName: "Shop name",
    shopNamePlaceholder: "e.g. Nakhla Cafe",
    shopSlug: "Shop link (slug)",
    brandColor: "Brand color",
    rewardTarget: "Stamps for reward",
    rewardLabel: "Reward label",
    defaultReward: "Free coffee",
    logoUrl: "Logo URL (optional)",
    staffPin: "Staff PIN",
    submit: "Create my shop",
    loading: "Creating...",
    errGeneric: "Something went wrong, please check your details",
    errNetwork: "Network error, please try again",
  },
  ar: {
    title: "محلك في دقيقة",
    shopName: "اسم المحل",
    shopNamePlaceholder: "مثال: كافيه النخلة",
    shopSlug: "لينك المحل",
    brandColor: "لون المحل",
    rewardTarget: "كام ستامب على المكافأة؟",
    rewardLabel: "المكافأة إيه؟",
    defaultReward: "قهوة مجانية",
    logoUrl: "اللوجو (اختياري)",
    staffPin: "كود الموظف",
    submit: "افتح المحل",
    loading: "لحظة...",
    errGeneric: "حصلت مشكلة، تأكد من البيانات",
    errNetwork: "النت فيه مشكلة، جرّب تاني",
  },
} as const;

export default function OnboardingPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [brandColor, setBrandColor] = useState("#A8532A");
  const [logoUrl, setLogoUrl] = useState("");
  const [rewardTarget, setRewardTarget] = useState(8);
  const [rewardLabel, setRewardLabel] = useState("Free coffee");
  const [staffPin, setStaffPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/owner/shop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          brand_color: brandColor,
          logo_url: logoUrl,
          reward_target: rewardTarget,
          reward_label: rewardLabel,
          staff_pin: staffPin,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        shop?: { slug?: string };
      };
      if (!res.ok) {
        setError(data.error || t.errGeneric);
        setLoading(false);
        return;
      }
      // Straight to the shop's own join page: the owner sees exactly what a
      // customer sees, and the link is ready to share.
      router.push(`/j/${data.shop?.slug || slug}`);
      router.refresh();
    } catch {
      setError(t.errNetwork);
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh p-5 bg-[#FBF8F4]">
      <div className="mx-auto w-full max-w-[980px] grid gap-6 lg:grid-cols-[440px_360px] justify-center items-start py-6">
      <form
        onSubmit={handleSubmit}
        className="w-full bg-white rounded-[22px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,.06),0_8px_24px_rgba(28,25,23,.06)] space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-[22px] font-semibold text-[#1C1917]">
            {t.title}
          </h1>
          <LanguageToggle />
        </div>

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.shopName}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4]"
            placeholder={t.shopNamePlaceholder}
          />
        </div>

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.shopSlug}
          </label>
          <input
            type="text"
            required
            dir="ltr"
            pattern="[a-z0-9-]{3,40}"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] text-left"
            placeholder="nakhla-cafe"
          />
        </div>

        <BrandColorPicker
          value={brandColor}
          onChange={setBrandColor}
          label={t.brandColor}
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[14px] font-medium mb-1">
              {t.rewardTarget}
            </label>
            <input
              type="number"
              min={2}
              max={20}
              required
              value={rewardTarget}
              onChange={(e) => setRewardTarget(Number(e.target.value))}
              className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.rewardLabel}
          </label>
          <input
            type="text"
            required
            value={rewardLabel}
            onChange={(e) => setRewardLabel(e.target.value)}
            className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4]"
          />
        </div>

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.logoUrl}
          </label>
          <input
            type="url"
            dir="ltr"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] text-left"
            placeholder="https://..."
          />
        </div>

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.staffPin}
          </label>
          <input
            type="tel"
            inputMode="numeric"
            required
            dir="ltr"
            value={staffPin}
            onChange={(e) => setStaffPin(e.target.value)}
            className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
            placeholder="1234"
          />
        </div>

        {error && (
          <p className="text-[14px] text-[#C0362C] font-medium" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-[56px] rounded-[16px] bg-[#A8532A] hover:bg-[#934621] text-white text-[17px] font-semibold transition-colors cursor-pointer"
        >
          {loading ? t.loading : t.submit}
        </button>
      </form>

      <div className="hidden lg:block lg:sticky lg:top-6">
        <CardPreview
          shopName={name}
          logoUrl={logoUrl || null}
          brandColor={brandColor}
          rewardTarget={rewardTarget}
          rewardLabel={rewardLabel}
        />
      </div>
      </div>
    </main>
  );
}
