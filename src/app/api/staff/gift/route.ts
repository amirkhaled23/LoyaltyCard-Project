import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import {
  parseMode,
  parsePointsTarget,
  parseRungs,
  resolveProgram,
} from "@/lib/loyalty";
import { milestoneTiers, readGiftsTaken, recordGift } from "@/lib/gifts";

const giftSchema = z.object({
  memberId: z.string().uuid(),
  at: z.coerce.number().int().min(1).max(1000000),
  idempotencyKey: z.string().min(8).max(120),
});

/**
 * Hand over one of the gifts along the way.
 *
 * It costs the member nothing: the balance is not touched, because the gifts
 * are there so a card does not stall halfway to the shop's target. Each gift is
 * handed over once per cycle; the target redemption resets the cycle.
 */
export async function POST(request: Request) {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const parsed = giftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: member } = await admin
    .from("members")
    .select("id, shop_id, name, program, points, stamps")
    .eq("id", parsed.data.memberId)
    .eq("shop_id", session.shopId)
    .maybeSingle();

  if (!member) {
    return NextResponse.json({ error: "الزبون ده مش موجود" }, { status: 404 });
  }

  const { data: shop } = await admin
    .from("shops")
    .select("loyalty_mode, points_target, reward_target, reward_tiers")
    .eq("id", session.shopId)
    .maybeSingle();

  if (!shop) {
    return NextResponse.json({ error: "المحل ده مش موجود" }, { status: 404 });
  }

  const program = resolveProgram(
    parseMode(shop.loyalty_mode),
    (member as { program?: unknown }).program
  );

  // One path for both card types: the target is whatever that card counts to,
  // and the balance is whatever it counts in.
  const target =
    program === "points"
      ? parsePointsTarget(shop.points_target)
      : Math.max(1, Math.round(Number(shop.reward_target) || 0));
  const rungs = milestoneTiers(parseRungs(shop.reward_tiers), target);
  const rung = rungs.find((tier) => tier.at === parsed.data.at);
  if (!rung) {
    return NextResponse.json(
      { error: "المكافأة دي مش على اللاّدر", applied: false },
      { status: 400 }
    );
  }

  const balance = Math.max(
    0,
    Number(
      program === "points"
        ? (member as { points?: unknown }).points
        : (member as { stamps?: unknown }).stamps
    ) || 0
  );
  if (balance < rung.at) {
    return NextResponse.json(
      { error: "الكارت لسه ما وصلش المكافأة دي", applied: false },
      { status: 400 }
    );
  }

  const taken = await readGiftsTaken(member.id as string);
  if (taken.includes(rung.at)) {
    return NextResponse.json(
      {
        error: "المكافأة دي اتسلّمت في الدورة دي",
        applied: false,
        gifts_taken: taken,
      },
      { status: 409 }
    );
  }

  const written = await recordGift({
    shopId: session.shopId,
    memberId: member.id as string,
    at: rung.at,
    key: parsed.data.idempotencyKey,
  });
  if (!written) {
    return NextResponse.json(
      { error: "مقدرناش نسجل الهدية، جرّب تاني", applied: false },
      { status: 500 }
    );
  }

  return NextResponse.json({
    applied: true,
    at: rung.at,
    label: rung.label,
    program,
    // The balance is deliberately untouched.
    balance,
    gifts_taken: [...taken, rung.at],
  });
}
