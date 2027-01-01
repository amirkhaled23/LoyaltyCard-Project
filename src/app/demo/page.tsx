import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LANG_COOKIE } from "@/lib/i18n";
import { DemoClient } from "./DemoClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Seal — 30-Second Instant Demo | جهّز ديمو كارت الولاء",
  description:
    "Build a live loyalty card, Wallet notification preview, QR, and Bio Link for any café in 30 seconds.",
};

export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<{
    name?: string;
    color?: string;
    reward?: string;
    target?: string;
    mode?: string;
    lat?: string;
    lng?: string;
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
  const mode: "stamps" | "points" = sp.mode === "points" ? "points" : "stamps";
  const rawTarget = Number(sp.target);
  const target =
    Number.isFinite(rawTarget) && rawTarget >= 2
      ? Math.min(mode === "points" ? 10000 : 20, Math.round(rawTarget))
      : mode === "points"
        ? 500
        : 6;
  const latNum = Number(sp.lat);
  const lngNum = Number(sp.lng);
  const hasCoords =
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum) &&
    latNum >= -90 &&
    latNum <= 90 &&
    lngNum >= -180 &&
    lngNum <= 180 &&
    !(latNum === 0 && lngNum === 0);

  return (
    <DemoClient
      initialLang={initialLang}
      initial={{
        name: rawName || (initialLang === "ar" ? "كافيه النور" : "Roast & Co."),
        color: rawColor,
        reward: rawReward || (initialLang === "ar" ? "قهوة مجانية ☕" : "Free Coffee ☕"),
        target,
        mode,
        lat: hasCoords ? String(Number(latNum.toFixed(6))) : "",
        lng: hasCoords ? String(Number(lngNum.toFixed(6))) : "",
      }}
    />
  );
}
