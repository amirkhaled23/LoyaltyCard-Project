import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { qrSvgFor } from "@/lib/qr-svg";
import { createAdminClient } from "@/lib/supabase/server";
import { getSiteUrl, getMissingEnvVars } from "@/lib/env";
import { assertCleanUrl } from "@/lib/links";
import { parseMode, parseProgram, parsePointsTarget } from "@/lib/loyalty";
import { readGiftsTakenForToken } from "@/lib/gifts";
import { CARD_LANG_COOKIE, LanguageProvider, type Language } from "@/lib/i18n";
import { isGoogleWalletEnabled } from "@/lib/google-wallet";
import { isAppleWalletVerified } from "@/lib/apple-wallet";
import {
  parseReviewShield,
  parseShopGrowth,
  parseSpinWheel,
  parseVipTiers,
  resolveVipTier,
} from "@/lib/shop-extras";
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
  slug?: string | null;
  address?: string | null;
  hours?: string | null;
  location_message?: string | null;
  reward_tiers?: unknown;
  latitude?: number | string | null;
  longitude?: number | string | null;
  radius_meters?: number | string | null;
  card_messages?: unknown;
};

/** Reward ladder rows a shop defined. Anything malformed is simply dropped. */
function parseTiers(raw: unknown): { at: number; label: string; icon?: string }[] {
  if (!Array.isArray(raw)) return [];
  const rows: { at: number; label: string; icon?: string }[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const at = Number((entry as { at?: unknown }).at);
    const label = (entry as { label?: unknown }).label;
    if (!Number.isFinite(at) || at <= 0 || at > 1000000) continue;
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
  // Everything the card needs in one round trip: the card_state RPC, the
  // member with its shop, and the gifts taken this cycle. The gift read is
  // keyed by the token rather than the member id, so it no longer has to wait
  // for the member row to come back first.
  const [{ data, error }, { data: memberRow }, giftsTaken] = await Promise.all([
    admin.rpc("card_state", { p_token: token }),
    admin
      .from("members")
      .select("id, phone, program, points, lifetime_stamps, shops(*)")
      .eq("card_token", token)
      .maybeSingle(),
    readGiftsTakenForToken(token),
  ]);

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

  const extraRow = memberRow as
    | {
        id?: string;
        phone?: string | null;
        program?: string | null;
        points?: number | null;
        lifetime_stamps?: number | null;
        shops?: ShopRow | ShopRow[] | null;
      }
    | null;
  const shopRow: ShopRow = Array.isArray(extraRow?.shops)
    ? extraRow?.shops[0] ?? {}
    : extraRow?.shops ?? {};

  // The card type belongs to the shop: when the owner switches, every member
  // switches with him. A shop still stored as "both" keeps each member's own
  // choice as the tiebreak.
  const shopMode = parseMode((shopRow as { loyalty_mode?: unknown }).loyalty_mode);
  const program =
    shopMode === "both" ? parseProgram(extraRow?.program) : shopMode;
  const points = Number(extraRow?.points ?? 0) || 0;
  const pointsTarget = parsePointsTarget(
    (shopRow as { points_target?: unknown }).points_target
  );

  const shopAddress = (shopRow.address || shopRow.location_message || "").trim();
  const growth = parseShopGrowth(shopRow.card_messages, program);
  const reviewShield = parseReviewShield(shopRow.card_messages);
  const spinWheel = parseSpinWheel(shopRow.card_messages, program);
  let spinAlreadyUsed = false;
  let spinWonLabel: string | null = null;
  if (spinWheel.enabled && extraRow?.id) {
    const { data: spinEvent } = await admin
      .from("stamp_events")
      .select("staff_label")
      .eq("member_id", extraRow.id)
      .eq("idempotency_key", `spin:${extraRow.id}`)
      .maybeSingle();
    if (spinEvent) {
      spinAlreadyUsed = true;
      const rawLabel = typeof spinEvent.staff_label === "string" ? spinEvent.staff_label : "";
      const match = rawLabel.match(/^spin:(bonus|perk|none):(.*)$/);
      if (match && match[1] === "perk" && match[2].trim()) {
        spinWonLabel = match[2].trim();
      }
    }
  }
  const activeCount = program === "points" ? points : Number(state.stamps ?? 0) || 0;
  const vipStatus = resolveVipTier(
    parseVipTiers(shopRow.card_messages, program),
    Math.max(activeCount, Math.round(Number(extraRow?.lifetime_stamps ?? 0) || 0))
  );
  const rewardTiers = parseTiers(shopRow.reward_tiers);
  const logoShape =
    typeof (shopRow as { logo_shape?: unknown }).logo_shape === "string"
      ? String((shopRow as { logo_shape?: unknown }).logo_shape)
      : undefined;
  const stampShape =
    typeof (shopRow as { stamp_shape?: unknown }).stamp_shape === "string"
      ? String((shopRow as { stamp_shape?: unknown }).stamp_shape)
      : undefined;

  const cardUrl = `${getSiteUrl()}/c/${token}`;
  // A BOM or a stray space here would be encoded straight into the QR.
  assertCleanUrl(cardUrl);
  const qrSvg = qrSvgFor(cardUrl, {
    margin: 0,
    dark: "#000000",
    light: "#FFFFFF",
    ecc: "L",
  });

  // A wallet the pass cannot be added to yet says so, once, instead of
  // pretending the button worked.
  const walletParam = (await searchParams)?.wallet || "";
  const walletNotice =
    walletParam === "google-missing"
      ? "google"
      : walletParam === "apple-missing"
        ? "apple"
        : walletParam === "error"
          ? "error"
          : null;

  const appleNativeEnabled = isAppleWalletVerified();
  const googleNativeEnabled = isGoogleWalletEnabled();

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
      shopSlug={(shopRow.slug || "").trim()}
      growth={growth}
      reviewShield={reviewShield}
      spinWheel={spinWheel.enabled ? spinWheel : null}
      spinAlreadyUsed={spinAlreadyUsed}
      spinWonLabel={spinWonLabel}
      rewardTiers={rewardTiers}
      stampShape={stampShape}
      logoShape={logoShape}
      wallet={{
        configured: appleNativeEnabled || googleNativeEnabled,
        appleUrl: null,
        googleUrl: null,
        appleNativeEnabled,
        googleNativeEnabled,
      }}
      build={process.env.VERCEL_GIT_COMMIT_SHA ?? null}
      program={program}
      points={points}
      pointsTarget={pointsTarget}
      giftsTaken={giftsTaken}
      vipStatus={vipStatus}
    />
    </LanguageProvider>
  );
}
