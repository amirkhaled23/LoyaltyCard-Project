import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LANG_COOKIE } from "@/lib/i18n";
import { DemoClient, type DemoIndustryId } from "./DemoClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Seal — See your shop's card in 30 seconds",
  description:
    "Type your shop name, pick your business type and brand colour, and preview a live digital loyalty card and mobile wallet pass in 30 seconds.",
};

const INDUSTRY_DEFAULTS: Record<
  DemoIndustryId,
  { color: string; shopEn: string; shopAr: string; rewardEn: string; rewardAr: string }
> = {
  cafe: {
    color: "#2D1E18",
    shopEn: "Roast & Co.",
    shopAr: "كافيه النور",
    rewardEn: "Free Coffee",
    rewardAr: "قهوة مجانية",
  },
  salon: {
    color: "#6B2D38",
    shopEn: "Nakhla Salon",
    shopAr: "صالون نخلة",
    rewardEn: "Free Trim",
    rewardAr: "حلاقة مجانية",
  },
  restaurant: {
    color: "#1B4332",
    shopEn: "Zeit & Zaatar",
    shopAr: "زيت وزعتر",
    rewardEn: "Free Mezze",
    rewardAr: "مزة مجانية",
  },
  bakery: {
    color: "#A8532A",
    shopEn: "Warm Oven",
    shopAr: "فرن الدار",
    rewardEn: "Free Pastry",
    rewardAr: "مخبوزات مجانية",
  },
};

function parseIndustry(raw: unknown): DemoIndustryId {
  if (raw === "salon" || raw === "restaurant" || raw === "bakery" || raw === "cafe") {
    return raw;
  }
  return "cafe";
}

export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<{
    name?: string;
    color?: string;
    reward?: string;
    target?: string;
    industry?: string;
  }>;
}) {
  const cookieStore = await cookies();
  const initialLang: "ar" | "en" =
    cookieStore.get(LANG_COOKIE)?.value === "ar" ? "ar" : "en";

  const sp = await searchParams;
  const industry = parseIndustry(sp.industry);
  const preset = INDUSTRY_DEFAULTS[industry];

  const rawName = typeof sp.name === "string" ? sp.name.trim().slice(0, 60) : "";
  const rawColor =
    typeof sp.color === "string" && /^#[0-9a-fA-F]{6}$/.test(sp.color.trim())
      ? sp.color.trim().toUpperCase()
      : preset.color;
  const rawReward = typeof sp.reward === "string" ? sp.reward.trim().slice(0, 60) : "";
  const rawTarget = Number(sp.target);
  const target =
    Number.isFinite(rawTarget) && rawTarget >= 2
      ? Math.min(10, Math.round(rawTarget))
      : 8;

  return (
    <DemoClient
      initialLang={initialLang}
      initial={{
        name: rawName || (initialLang === "ar" ? preset.shopAr : preset.shopEn),
        color: rawColor,
        reward: rawReward || (initialLang === "ar" ? preset.rewardAr : preset.rewardEn),
        target,
        industry,
      }}
    />
  );
}
