import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { qrSvgFor } from "@/lib/qr-svg";
import { createAdminClient } from "@/lib/supabase/server";
import { getSiteUrl, getMissingEnvVars } from "@/lib/env";
import { assertCleanUrl } from "@/lib/links";
import { parseMode, parseProgram, parsePointsTarget } from "@/lib/loyalty";
import { CARD_LANG_COOKIE, LanguageProvider, type Language } from "@/lib/i18n";
import { walletReadyForShop } from "@/lib/passlet";
import { stripCropFrom } from "@/lib/wallet-card";
import { SetupScreen } from "@/components/SetupScreen";
import { CardView } from "./CardView";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  // The customer's own choice, not the shop owner's dashboard language: a card
  // opened from a QR starts in English unless this visitor picked Arabic here.
  const lang = cookieStore.get(CARD_LANG_COOKIE)?.value === "ar" ? "ar" : "en";
  return {
    title: lang === "ar" ? "كارتك — سيل" : "Your card — Seal",
    robots: {
      index: false,
      follow: false,
    },
  };
}

type ShopRow = {
  id?: string;
  passlet_template_id?: string | null;
  address?: string | null;
  hours?: string | null;
  location_message?: string | null;
  reward_tiers?: unknown;
  latitude?: number | string | null;
  longitude?: number | string | null;
  radius_meters?: number | string | null;
};

/** A coordinate the card can trust, or null. Anything else is ignored. */
function parseCoord(
  raw: number | string | null | undefined,
  min: number,
  max: number
): number | null {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max) return null;
  return value;
}

/** How near counts as "at the shop", in metres. */
function parseRadius(raw: number | string | null | undefined): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 50 || value > 20000) return 200;
  return Math.round(value);
}

/** Reward ladder rows a shop defined. Anything malformed is simply dropped. */
function parseTiers(raw: unknown): { at: number; label: string; icon?: string }[] {
  if (!Array.isArray(raw)) return [];
  const rows: { at: number; label: string; icon?: string }[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const at = Number((entry as { at?: unknown }).at);
    const label = (entry as { label?: unknown }).label;
    if (!Number.isFinite(at) || at <= 0 || at > 999) continue;
    // A count with no text is still a rung: the card shows the shop's reward
    // name for it rather than dropping the row the owner just typed.
    const icon = (entry as { icon?: unknown }).icon;
    rows.push({
      at: Math.round(at),
      label: typeof label === "string" ? label.trim().slice(0, 60) : "",
      icon: typeof icon === "string" && /^[a-z]{3,16}$/.test(icon) ? icon : undefined,
    });
  }
  return rows.sort((a, b) => a.at - b.at).slice(0, 6);
}

/** Last 8 digits of the phone, grouped 4-4: the code staff can type in. */
function memberCodeFrom(phone: string | null | undefined): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length < 8) return "";
  const tail = digits.slice(-8);
  return `${tail.slice(0, 4)} ${tail.slice(4)}`;
}

export default async function CardPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ wallet?: string }>;
}) {
  // A card opens in English unless this visitor chose Arabic on a card before.
  const cardCookieStore = await cookies();
  const cardLang: Language =
    cardCookieStore.get(CARD_LANG_COOKIE)?.value === "ar" ? "ar" : "en";

  const missing = getMissingEnvVars();
  if (missing.length > 0) {
    return <SetupScreen missing={missing} />;
  }

  const { token } = await params;
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("card_state", { p_token: token });

  if (error || !data || data.length === 0) {
    notFound();
  }

  const state = data[0] as {
    shop_name: string;
    brand_color: string;
    logo_url: string | null;
    member_name: string;
    stamps: number;
    reward_target: number;
    reward_label: string;
    created_at: string;
  };

  // Optional extras for the card footer and the member code. select("*") on the
  // joined shop means a shop without address/hours columns simply renders less.
  const { data: extra } = await admin
    .from("members")
    .select("phone, shops(*)")
    .eq("card_token", token)
    .maybeSingle();

  const extraRow = extra as
    | {
        phone?: string | null;
        shops?: ShopRow | ShopRow[] | null;
      }
    | null;
  const shopRow: ShopRow = Array.isArray(extraRow?.shops)
    ? extraRow?.shops[0] ?? {}
    : extraRow?.shops ?? {};

  // Which card this member joined, and their points. A separate query so a
  // database without the points migration still opens every card.
  const { data: programRow } = await admin
    .from("members")
    .select("program, points")
    .eq("card_token", token)
    .maybeSingle();
  // The card type belongs to the shop: when the owner switches, every member
  // switches with him. A shop still stored as "both" keeps each member's own
  // choice as the tiebreak.
  const shopMode = parseMode((shopRow as { loyalty_mode?: unknown }).loyalty_mode);
  const program =
    shopMode === "both" ? parseProgram(programRow?.program) : shopMode;
  const points = Number(programRow?.points ?? 0) || 0;
  const pointsTarget = parsePointsTarget(
    (shopRow as { points_target?: unknown }).points_target
  );

  const shopAddress = (shopRow.address || shopRow.location_message || "").trim();
  const rewardTiers = parseTiers(shopRow.reward_tiers);
  // The shop's own picture and the part of it the card shows. The same three
  // columns the wallet page writes, read here so the member sees the photo the
  // owner framed instead of only ever seeing it on the design screen.
  const stripRow = shopRow as {
    wallet_strip_url?: string | null;
    strip_focus_x?: number | null;
    strip_focus_y?: number | null;
    strip_zoom?: number | null;
  };
  const stripUrl = (stripRow.wallet_strip_url || "").trim() || null;
  const stripCrop = stripCropFrom(stripRow);

  const logoShape =
    typeof (shopRow as { logo_shape?: unknown }).logo_shape === "string"
      ? String((shopRow as { logo_shape?: unknown }).logo_shape)
      : undefined;
  const stampShape =
    typeof (shopRow as { stamp_shape?: unknown }).stamp_shape === "string"
      ? String((shopRow as { stamp_shape?: unknown }).stamp_shape)
      : undefined;

  // The add-to-wallet button points at /api/wallet/<token>, which resolves the
  // member's pass and redirects to it. Looking the hosted link up here instead
  // put a Passlet round trip in front of every card open, for a button most
  // customers never press.
  // Per shop, not per product: the account is one, but a shop with no template
  // of its own has nothing to issue from yet, and its button must say so.
  const passletConfigured = await walletReadyForShop(
    shopRow.id || "",
    shopRow.passlet_template_id ?? null
  );

  const cardUrl = `${getSiteUrl()}/c/${token}`;
  // A BOM or a stray space here would be encoded straight into the QR.
  assertCleanUrl(cardUrl);
  const qrSvg = qrSvgFor(cardUrl, {
    margin: 0,
    dark: "#1C1917",
    light: "#FFFFFF",
  });

  // A wallet the pass cannot be added to yet says so, once, instead of
  // pretending the button worked.
  const walletParam = (await searchParams)?.wallet || "";
  const walletNotice =
    walletParam === "google-missing"
      ? "google"
      : walletParam === "apple-missing"
        ? "apple"
        : null;

  return (
    <LanguageProvider initialLang={cardLang} cookieName={CARD_LANG_COOKIE}>
    <CardView
      token={token}
      walletNotice={walletNotice}
      initialState={state}
      qrSvg={qrSvg}
      memberCode={memberCodeFrom(extraRow?.phone)}
      shopAddress={shopAddress}
      shopHours={(shopRow.hours || "").trim()}
      rewardTiers={rewardTiers}
      stampShape={stampShape}
      logoShape={logoShape}
      stripUrl={stripUrl}
      stripCrop={stripCrop}
      wallet={{
        configured: passletConfigured,
        appleUrl: null,
        googleUrl: null,
      }}
      build={process.env.VERCEL_GIT_COMMIT_SHA ?? null}
      program={program}
      points={points}
      pointsTarget={pointsTarget}
    />
    </LanguageProvider>
  );
}
