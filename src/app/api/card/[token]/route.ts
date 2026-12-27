import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveProgram } from "@/lib/loyalty";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 8) {
    return NextResponse.json({ error: "الكارت ده مش موجود" }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("card_state", { p_token: token });

  if (error || !data || data.length === 0) {
    return NextResponse.json({ error: "الكارت ده مش موجود" }, { status: 404 });
  }

  // Points travel with the card so a points card updates live too. Read on
  // their own: a database without the points migration still returns a card.
  const { data: pointsRow } = await admin
    .from("members")
    .select("program, points, shop_id")
    .eq("card_token", token)
    .maybeSingle();

  // The card type belongs to the shop, read fresh on every call: the member's
  // own program only decides for a shop that still offers both. A card left
  // open on a phone must never keep the type the shop had when it was opened.
  let shopMode: unknown = null;
  if (pointsRow?.shop_id) {
    const { data: modeRow } = await admin
      .from("shops")
      .select("loyalty_mode")
      .eq("id", pointsRow.shop_id)
      .maybeSingle();
    shopMode = modeRow?.loyalty_mode ?? null;
  }

  return NextResponse.json({
    ...data[0],
    program: resolveProgram(shopMode, pointsRow?.program),
    points: Number(pointsRow?.points ?? 0) || 0,
    // The card compares this with the build it loaded and reloads itself when
    // a newer deploy is live.
    build: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
  });
}
