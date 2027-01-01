import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { getViewerShop } from "@/lib/viewer-shop";
import { AppSubHeader } from "@/components/AppSubHeader";
import { LaunchChecklist } from "@/components/LaunchChecklist";
import { shiftKey, todayKey, type CardFilter } from "@/lib/analytics";
import { loadShopAnalyticsV1 } from "@/lib/analytics-v1";
import { parsePrivateFeedback } from "@/lib/shop-extras";
import { getDeliverablePassMemberIds } from "@/lib/wallet-notify";
import { AnalyticsClient } from "./AnalyticsClient";

export const dynamic = "force-dynamic";

const MAX_RANGE_DAYS = 365;

function asDayKey(value: string | undefined): string | null {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function asCardFilter(value: string | undefined): CardFilter {
  if (value === "stamps" || value === "points") return value;
  return "all";
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    card?: string;
  }>;
}) {
  const supabase = await createClient();
  const viewer = await getViewer();

  if (!viewer) redirect("/login");

  const shop = await getViewerShop(viewer.id);
  if (!shop) redirect("/onboarding");

  const today = todayKey();
  const params = await searchParams;
  const cardFilter = asCardFilter(params?.card);

  let to = asDayKey(params?.to) || today;
  let from = asDayKey(params?.from) || shiftKey(to, -29);
  if (from > to) {
    const swap = from;
    from = to;
    to = swap;
  }
  if (to > today) to = today;
  if (from > to) from = to;
  const minAllowedFrom = shiftKey(to, -(MAX_RANGE_DAYS - 1));
  if (from < minAllowedFrom) from = minAllowedFrom;

  if (asDayKey(params?.from) !== from || asDayKey(params?.to) !== to) {
    const next = new URLSearchParams();
    next.set("from", from);
    next.set("to", to);
    if (cardFilter !== "all") next.set("card", cardFilter);
    redirect(`/app/analytics?${next.toString()}`);
  }

  const [
    { data: shopMeta },
    passSets,
  ] = await Promise.all([
    supabase
      .from("shops")
      .select(
        "id, loyalty_mode, reward_target, points_target, egp_per_point, wallet_bg_color, wallet_strip_url, card_messages"
      )
      .eq("id", shop.id)
      .maybeSingle(),
    getDeliverablePassMemberIds(shop.id),
  ]);

  const summary = await loadShopAnalyticsV1({
    supabase,
    shop: {
      id: shop.id,
      loyalty_mode: shopMeta?.loyalty_mode ?? shop.loyalty_mode,
      reward_target: shopMeta?.reward_target ?? shop.reward_target,
      points_target: shopMeta?.points_target,
      egp_per_point: shopMeta?.egp_per_point,
    },
    from,
    to,
    cardFilter,
    deliverableMemberIds: passSets.deliverable,
  });

  const hasCustomCard = Boolean(
    shop.logo_url ||
      (shop.brand_color && shop.brand_color.toUpperCase() !== "#A8532A")
  );
  const hasWalletStyled = Boolean(
    shopMeta?.wallet_bg_color || shopMeta?.wallet_strip_url
  );
  const initialFeedback = parsePrivateFeedback(shopMeta?.card_messages);

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-4 py-6 sm:px-5 md:px-8 max-w-[1040px] mx-auto space-y-5">
      <AppSubHeader titleEn="Analytics" titleAr="التحليلات" />
      <LaunchChecklist
        shopSlug={shop.slug}
        hasCustomCard={hasCustomCard}
        hasWalletStyled={hasWalletStyled}
        memberCount={summary.cardCounts.all}
      />
      <AnalyticsClient
        summary={summary}
        today={today}
        shopId={shop.id}
        shopName={shop.name}
        initialFeedback={initialFeedback}
      />
    </main>
  );
}
