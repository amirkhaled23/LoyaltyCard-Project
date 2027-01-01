import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LANG_COOKIE } from "@/lib/i18n";
import { DemoClient } from "./DemoClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Seal — See your shop's card in 30 seconds",
  description:
    "Type your shop name, pick your brand colour, and preview a live digital loyalty card, Wallet alert, and Bio link in 30 seconds.",
};

export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<{
    name?: string;
    color?: string;
    reward?: string;
    target?: string;
  }>;
}) {
  const cookieStore = await cookies();
  const initialLang: "ar" | "en" =
    cookieStore.get(LANG_COOKIE)?.value === "ar" ? "ar" : "en";

  const sp = await searchParams;
  const rawName = typeof sp.name === "string" ? sp.name.trim().slice(0, 60) : "";
  const rawColor =
    typeof sp.color === "string" && /^#[0-9a-fA-F]{6}$/.test(sp.color.trim())
      ? sp.color.trim().toUpperCase()
      : "#A8532A";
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
        name: rawName || (initialLang === "ar" ? "كافيه النور" : "Roast & Co."),
        color: rawColor,
        reward: rawReward || (initialLang === "ar" ? "قهوة مجانية" : "Free Coffee"),
        target,
      }}
    />
  );
}
