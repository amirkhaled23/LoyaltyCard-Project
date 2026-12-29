import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { readGiftsTaken } from "@/lib/gifts";

/** Which gifts this member already took in the current cycle. */
export async function GET(request: Request) {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const memberId = new URL(request.url).searchParams.get("memberId") || "";
  if (!memberId) {
    return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: member } = await admin
    .from("members")
    .select("id, points")
    .eq("id", memberId)
    .eq("shop_id", session.shopId)
    .maybeSingle();

  if (!member) {
    return NextResponse.json({ error: "الزبون ده مش موجود" }, { status: 404 });
  }

  return NextResponse.json({
    gifts_taken: await readGiftsTaken(member.id as string),
    points: Math.max(0, Number((member as { points?: unknown }).points) || 0),
  });
}
