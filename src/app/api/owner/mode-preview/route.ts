import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { parseMode } from "@/lib/loyalty";
import { planConversion } from "@/lib/loyalty-convert";

/**
 * What switching the card type would do to the members, before anything is
 * saved: how many move, and a couple of worked examples.
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const url = new URL(request.url);
  const shopId = url.searchParams.get("shop") || "";
  const target = url.searchParams.get("mode");
  if (!shopId || (target !== "stamps" && target !== "points")) {
    return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("id, reward_target")
    .eq("id", shopId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!shop) {
    return NextResponse.json({ error: "المحل مش موجود" }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: loyalty } = await admin
    .from("shops")
    .select("loyalty_mode, points_target")
    .eq("id", shopId)
    .maybeSingle();

  const from = parseMode(loyalty?.loyalty_mode) === "points" ? "points" : "stamps";
  const pointsTarget = Math.max(1, Number(loyalty?.points_target ?? 500) || 500);
  const stampsTarget = Math.max(2, Number(shop.reward_target ?? 8) || 8);

  const { data: rows } = await admin
    .from("members")
    .select("id, stamps, points")
    .eq("shop_id", shopId);

  const plan = planConversion({
    rows: (rows || []) as { id: string; stamps: number; points: number }[],
    from,
    to: target,
    stampsTarget,
    pointsTarget,
  });

  return NextResponse.json({
    from: plan.from,
    to: plan.to,
    affected: plan.affected,
    sample: plan.sample,
    stamps_target: stampsTarget,
    points_target: pointsTarget,
  });
}
