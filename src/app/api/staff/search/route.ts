import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { toWesternDigits } from "@/lib/phone";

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
    .select("reward_target, reward_label")
    .eq("id", session.shopId)
    .single();

  const rewardTarget = shop?.reward_target ?? 8;
  const rewardLabel = shop?.reward_label ?? "قهوة مجانية";

  if (token) {
    const { data: members } = await admin
      .from("members")
      .select("id, name, phone, phone_last4, stamps, last_visit_at")
      .eq("shop_id", session.shopId)
      .eq("card_token", token)
      .limit(1);

    return NextResponse.json({
      members: members || [],
      rewardTarget,
      rewardLabel,
    });
  }

  if (sync) {
    const { data: members } = await admin
      .from("members")
      .select("id, name, phone, phone_last4, stamps, last_visit_at")
      .eq("shop_id", session.shopId)
      .order("last_visit_at", { ascending: false, nullsFirst: false })
      .limit(500);

    return NextResponse.json({
      members: members || [],
      rewardTarget,
      rewardLabel,
    });
  }

  const rawDigits = toWesternDigits(rawQ).replace(/\D/g, "");
  const normalizedQ = rawDigits.replace(/^20/, "").replace(/^0+/, "").slice(-9);
  let query = admin
    .from("members")
    .select("id, name, phone, phone_last4, stamps, last_visit_at")
    .eq("shop_id", session.shopId);

  if (normalizedQ.length > 0) {
    query = query.ilike("phone", `%${normalizedQ}%`);
  } else {
    query = query.order("last_visit_at", { ascending: false, nullsFirst: false });
  }

  const { data: members } = await query.limit(8);

  return NextResponse.json({
    members: members || [],
    rewardTarget,
    rewardLabel,
  });
}
