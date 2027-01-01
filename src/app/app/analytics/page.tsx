import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { getViewerShop } from "@/lib/viewer-shop";
import { AppSubHeader } from "@/components/AppSubHeader";
import { LaunchChecklist } from "@/components/LaunchChecklist";
import {
  dayKey,
  dayKeysBetween,
  shiftKey,
  summarise,
  todayKey,
  type AnalyticsMetric,
  type CardFilter,
  type EventRow,
  type MemberRow,
} from "@/lib/analytics";
import { parseEgpPerPoint, parseMode, parsePointsTarget } from "@/lib/loyalty";
import { parsePrivateFeedback, parseRoiAvgCheckEgp } from "@/lib/shop-extras";
import { AnalyticsClient } from "./AnalyticsClient";

export const dynamic = "force-dynamic";

const EVENT_CAP = 20000;
const MAX_RANGE_DAYS = 365;

function asDayKey(value: string | undefined): string | null {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function asCardFilter(value: string | undefined): CardFilter {
  if (value === "stamps" || value === "points") return value;
  return "all";
}

function asMetric(value: string | undefined): AnalyticsMetric {
  if (
    value === "visits" ||
    value === "newMembers" ||
    value === "earned" ||
    value === "rewards"
  ) {
    return value;
  }
  return "visits";
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    card?: string;
    metric?: string;
  }>;
}) {
  const supabase = await createClient();
  const viewer = await getViewer();

  if (!viewer) redirect("/login");

  const shop = await getViewerShop(viewer.id);

  if (!shop) redirect("/onboarding");

  const today = todayKey();
  const joinKey = dayKey(shop.created_at || new Date()) || today;

  const params = await searchParams;
  const cardFilter = asCardFilter(params?.card);
  const initialMetric = asMetric(params?.metric);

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
    if (initialMetric !== "visits") next.set("metric", initialMetric);
    redirect(`/app/analytics?${next.toString()}`);
  }

  const spanDays = Math.max(1, dayKeysBetween(from, to).length);
  const earliestNeeded =
    shiftKey(from, -(spanDays + 1)) < joinKey
      ? shiftKey(from, -(spanDays + 1))
      : shiftKey(joinKey, -1);
  const since = new Date(`${earliestNeeded}T00:00:00Z`).toISOString();

  const [
    { data: membersFull, error: membersErr },
    { data: events },
    { data: loyalty },
    { data: walletExtras },
    { data: extrasRow },
    { data: stampValRow },
  ] = await Promise.all([
    supabase
      .from("members")
      .select(
        "id, name, phone, program, stamps, points, created_at, last_visit_at, comeback_nudged_at"
      )
      .eq("shop_id", shop.id),
    supabase
      .from("stamp_events")
      .select("kind, delta, staff_label, created_at, member_id")
      .eq("shop_id", shop.id)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(EVENT_CAP),
    supabase
      .from("shops")
      .select("loyalty_mode, points_target, egp_per_point")
      .eq("id", shop.id)
      .maybeSingle(),
    supabase
      .from("shops")
      .select("wallet_bg_color, wallet_strip_url")
      .eq("id", shop.id)
      .maybeSingle(),
    supabase
      .from("shops")
      .select("card_messages")
      .eq("id", shop.id)
      .maybeSingle(),
    supabase
      .from("shops")
      .select("stamp_value_egp")
      .eq("id", shop.id)
      .maybeSingle(),
  ]);

  let members = membersFull as
    | (MemberRow & { comeback_nudged_at?: string | null })[]
    | null;
  if (membersErr) {
    const { data: fallbackMembers } = await supabase
      .from("members")
      .select("id, name, phone, stamps, points, created_at, last_visit_at")
      .eq("shop_id", shop.id);
    members = fallbackMembers as
      | (MemberRow & { comeback_nudged_at?: string | null })[]
      | null;
  }

  const nudgedAt: Record<string, string | null> = {};
  for (const row of members || []) {
    if (row.comeback_nudged_at !== undefined) {
      nudgedAt[row.id] = row.comeback_nudged_at;
    }
  }

  const shopMode = loyalty?.loyalty_mode ?? shop.loyalty_mode ?? "stamps";
  const summary = summarise({
    members: (members as MemberRow[] | null) || [],
    events: (events as EventRow[] | null) || [],
    rewardTarget: shop.reward_target,
    shopMode,
    cardFilter,
    program: parseMode(shopMode) === "points" ? "points" : "stamps",
    pointsTarget: parsePointsTarget(loyalty?.points_target),
    egpPerPoint: parseEgpPerPoint(loyalty?.egp_per_point),
    today,
    from,
    to,
    capped: (events?.length || 0) >= EVENT_CAP,
    nudgedAt,
  });

  const hasCustomCard = Boolean(
    shop.logo_url ||
      (shop.brand_color && shop.brand_color.toUpperCase() !== "#A8532A")
  );
  const hasWalletStyled = Boolean(
    walletExtras?.wallet_bg_color || walletExtras?.wallet_strip_url
  );

  const initialAvgCheckEgp = parseRoiAvgCheckEgp(
    extrasRow?.card_messages,
    (stampValRow as { stamp_value_egp?: number | string | null } | null)?.stamp_value_egp
  );
  const initialFeedback = parsePrivateFeedback(extrasRow?.card_messages);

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
        joinKey={joinKey}
        today={today}
        initialMetric={initialMetric}
        shopName={shop.name}
        shopBase={{
          id: shop.id,
          name: shop.name,
          slug: shop.slug,
          brand_color: shop.brand_color || "#A8532A",
          logo_url: shop.logo_url || null,
          reward_target: shop.reward_target,
          reward_label: shop.reward_label,
        }}
        initialAvgCheckEgp={initialAvgCheckEgp}
        initialFeedback={initialFeedback}
      />
    </main>
  );
}
