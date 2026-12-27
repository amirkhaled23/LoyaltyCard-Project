import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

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
    .select("program, points")
    .eq("card_token", token)
    .maybeSingle();

  return NextResponse.json({
    ...data[0],
    program: pointsRow?.program ?? "stamps",
    points: Number(pointsRow?.points ?? 0) || 0,
    // The card compares this with the build it loaded and reloads itself when
    // a newer deploy is live.
    build: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
  });
}
