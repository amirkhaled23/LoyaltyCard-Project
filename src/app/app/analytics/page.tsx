import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { getViewerShop } from "@/lib/viewer-shop";
import { AppSubHeader } from "@/components/AppSubHeader";
import { LaunchChecklist } from "@/components/LaunchChecklist";
import {
  dayKey,
  shiftKey,
  summarise,
  todayKey,
  type EventRow,
  type MemberRow,
} from "@/lib/analytics";
import { parseEgpPerPoint, parseMode, parsePointsTarget } from "@/lib/loyalty";
import { AnalyticsClient } from "./AnalyticsClient";

export const dynamic = "force-dynamic";

// Past this many events the oldest ones are not read, and the page says so
// rather than quietly counting part of the history.
const EVENT_CAP = 20000;

function asDayKey(value: string | undefined): string | null {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const supabase = await createClient();
  const viewer = await getViewer();

  if (!viewer) redirect("/login");

  const shop = await getViewerShop(viewer.id);

  if (!shop) redirect("/onboarding");

  const today = todayKey();
  // The earliest day the owner can look at: the day the shop joined.
  const joinKey = dayKey(shop.created_at || new Date()) || today;

  const params = await searchParams;
  let to = asDayKey(params?.to) || today;
  let from = asDayKey(params?.from) || shiftKey(to, -6);
  if (from > to) {
    const swap = from;
    from = to;
    to = swap;
  }
  if (from < joinKey) from = joinKey;
  if (to > today) to = today;
  if (to < from) to = from;

  // Keep the address bar honest: a swapped or out-of-range link is rewritten to
  // the period actually shown, so a copied link opens the same numbers.
  if (asDayKey(params?.from) !== from || asDayKey(params?.to) !== to) {
    redirect(`/app/analytics?from=${from}&to=${to}`);
  }

  // One spare day before the range so a shop day that starts the evening before
  // in UTC is not cut off.
  const since = new Date(`${shiftKey(joinKey, -1)}T00:00:00Z`).toISOString();

  // Three independent reads (merged comeback_nudged_at into members select).
  const [{ data: membersWithNudge, error: membersErr }, { data: events }, { data: loyalty }] =
    await Promise.all([
      supabase
        .from("members")
        .select("id, name, phone, stamps, points, created_at, last_visit_at, comeback_nudged_at")
        .eq("shop_id", shop.id),
      // The same event log the Numbers page reads, so the two pages cannot tell
      // different stories about the same visit.
      supabase
        .from("stamp_events")
        .select("kind, delta, staff_label, created_at, member_id")
        .eq("shop_id", shop.id)
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(EVENT_CAP),
      // The shop's card type, on its own query so a database without the
      // points migration still opens the page, on stamps.
      supabase
        .from("shops")
        .select("loyalty_mode, points_target, egp_per_point")
        .eq("id", shop.id)
        .maybeSingle(),
    ]);

  let members = membersWithNudge as (MemberRow & { comeback_nudged_at?: string | null })[] | null;
  if (membersErr) {
    const { data: fallbackMembers } = await supabase
      .from("members")
      .select("id, name, phone, stamps, points, created_at, last_visit_at")
      .eq("shop_id", shop.id);
    members = fallbackMembers as (MemberRow & { comeback_nudged_at?: string | null })[] | null;
  }

  const nudgedAt: Record<string, string | null> = {};
  for (const row of members || []) {
    if (row.comeback_nudged_at !== undefined) {
      nudgedAt[row.id] = row.comeback_nudged_at;
    }
  }

  const summary = summarise({
    members: (members as MemberRow[] | null) || [],
    events: (events as EventRow[] | null) || [],
    rewardTarget: shop.reward_target,
    program: parseMode(loyalty?.loyalty_mode) === "points" ? "points" : "stamps",
    pointsTarget: parsePointsTarget(loyalty?.points_target),
    egpPerPoint: parseEgpPerPoint(loyalty?.egp_per_point),
    today,
    from,
    to,
    capped: (events?.length || 0) >= EVENT_CAP,
    nudgedAt,
  });

  const { data: walletExtras } = await supabase
    .from("shops")
    .select("wallet_bg_color, wallet_strip_url")
    .eq("id", shop.id)
    .maybeSingle();

  const hasCustomCard = Boolean(
    shop.logo_url ||
      (shop.brand_color && shop.brand_color.toUpperCase() !== "#A8532A")
  );
  const hasWalletStyled = Boolean(
    walletExtras?.wallet_bg_color || walletExtras?.wallet_strip_url
  );

  return (
    <main className="min-h-dvh bg-[#F7F6F4] px-5 py-8 md:px-8 max-w-[980px] mx-auto space-y-6">
      <AppSubHeader titleEn="Analytics" titleAr="التحليلات" />
      <LaunchChecklist
        shopSlug={shop.slug}
        hasCustomCard={hasCustomCard}
        hasWalletStyled={hasWalletStyled}
        memberCount={summary.totalMembers}
      />
      <AnalyticsClient summary={summary} joinKey={joinKey} today={today} />
    </main>
  );
}
