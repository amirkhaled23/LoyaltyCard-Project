import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { toWesternDigits } from "@/lib/phone";
import {
  parseEgpPerPoint,
  parseMode,
  parsePointsTarget,
  resolveProgram,
} from "@/lib/loyalty";

const GIFT_PREFIX = "gift:";

/**
 * Points, card type, and gifts taken in the current cycle are read in parallel
 * alongside the member list so the staff sheet shows "Hand over" / "Taken this
 * cycle" at 0ms when opening a customer instead of waiting on a second request.
 */
async function withProgram<T extends { id: string; stamps: number }>(
  admin: ReturnType<typeof createAdminClient>,
  members: T[] | null,
  shopMode: unknown,
  shopId: string
) {
  const list = members || [];
  if (list.length === 0)
    return [] as (T & { program: string; points: number; gifts_taken: number[] })[];

  const ids = list.map((m) => m.id);
  const [{ data: rows }, { data: giftEvents }] = await Promise.all([
    admin.from("members").select("id, program, points").in("id", ids),
    admin
      .from("stamp_events")
      .select("member_id, kind, staff_label")
      .eq("shop_id", shopId)
      .in("member_id", ids)
      .in("kind", ["adjust", "redeem"])
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);

  const byId = new Map(
    (rows || []).map((row) => [
      String((row as { id: string }).id),
      row as { program?: string; points?: number },
    ])
  );

  const giftsByMember = new Map<string, number[]>();
  const closedMembers = new Set<string>();
  for (const row of giftEvents || []) {
    const mid = String((row as { member_id?: unknown }).member_id ?? "");
    if (!mid || closedMembers.has(mid)) continue;
    const kind = String((row as { kind?: unknown }).kind ?? "");
    const label = String((row as { staff_label?: unknown }).staff_label ?? "");
    const isGift = label.startsWith(GIFT_PREFIX);
    if (kind === "redeem" && !isGift) {
      closedMembers.add(mid);
      continue;
    }
    if (kind === "adjust" && isGift) {
      const at = Number(label.slice(GIFT_PREFIX.length));
      if (Number.isFinite(at)) {
        const prev = giftsByMember.get(mid) || [];
        prev.push(Math.round(at));
        giftsByMember.set(mid, prev);
      }
    }
  }

  // The shop decides the card type; a member's own program only breaks the tie
  // for a shop that still offers both. A member who joined on the other card
  // must not keep showing it after the shop switches.
  return list.map((m) => ({
    ...m,
    program: resolveProgram(shopMode, byId.get(m.id)?.program),
    points: Number(byId.get(m.id)?.points ?? 0) || 0,
    gifts_taken: Array.from(new Set(giftsByMember.get(m.id) || [])),
  }));
}

export async function GET(request: Request) {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`staff-search:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "حاول تاني بعد شوية" }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const rawQ = (searchParams.get("q") || "").trim();
  const token = (searchParams.get("token") || "").trim();
  const sync = searchParams.get("sync") === "1";

  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select(
      "reward_target, reward_label, reward_tiers, loyalty_mode, points_target, egp_per_point"
    )
    .eq("id", session.shopId)
    .single();

  const rewardTarget = shop?.reward_target ?? 8;
  const rewardLabel = shop?.reward_label ?? "قهوة مجانية";
  const shopMeta = {
    rewardTarget,
    rewardLabel,
    rewardTiers: Array.isArray(shop?.reward_tiers)
      ? (shop.reward_tiers as { at: number; label: string }[])
      : [],
    loyaltyMode: parseMode(shop?.loyalty_mode),
    pointsTarget: parsePointsTarget(shop?.points_target),
    egpPerPoint: parseEgpPerPoint(shop?.egp_per_point),
  };

  if (token) {
    const { data: members } = await admin
      .from("members")
      .select("id, name, phone, phone_last4, stamps, last_visit_at, card_token")
      .eq("shop_id", session.shopId)
      .eq("card_token", token)
      .limit(1);

    return NextResponse.json({
      members: await withProgram(admin, members, shop?.loyalty_mode, session.shopId),
      rewardTarget,
      rewardLabel,
      shop: shopMeta,
    });
  }

  if (sync) {
    const { data: members } = await admin
      .from("members")
      .select("id, name, phone, phone_last4, stamps, last_visit_at, card_token")
      .eq("shop_id", session.shopId)
      // Newest member first: a person who joined a minute ago has no visit yet,
      // and sorting by last visit alone pushed them off the end of the list.
      .order("created_at", { ascending: false })
      .limit(500);

    return NextResponse.json({
      members: await withProgram(admin, members, shop?.loyalty_mode, session.shopId),
      rewardTarget,
      rewardLabel,
      shop: shopMeta,
    });
  }

  const rawDigits = toWesternDigits(rawQ).replace(/\D/g, "");
  const normalizedQ = rawDigits.replace(/^20/, "").replace(/^0+/, "").slice(-9);
  // Anything left once the digits are gone is a name: staff look people up by
  // the name on the card as often as by the number.
  const nameQ = rawQ.replace(/[0-9٠-٩\s]+/g, " ").trim();
  let query = admin
    .from("members")
    .select("id, name, phone, phone_last4, stamps, last_visit_at, card_token")
    .eq("shop_id", session.shopId);

  if (normalizedQ.length > 0) {
    query = query.ilike("phone", `%${normalizedQ}%`);
  } else if (nameQ.length > 0) {
    query = query.ilike("name", `%${nameQ}%`);
  } else {
    // Newest first, and room for more than a handful: a cap of eight sorted by
    // last visit hid every member who had not been stamped yet.
    query = query.order("created_at", { ascending: false });
  }

  // A search narrows; the plain list is the shop's members and nothing else,
  // so it is not capped at a handful.
  const { data: members } = await query.limit(normalizedQ || nameQ ? 50 : 500);

  return NextResponse.json({
    members: await withProgram(admin, members, shop?.loyalty_mode, session.shopId),
    rewardTarget,
    rewardLabel,
    shop: shopMeta,
  });
}
