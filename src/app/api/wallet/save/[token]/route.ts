import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { isWalletConfigured } from "@/lib/env";
import { createSaveWalletUrl } from "@/lib/wallet";

export async function POST(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  if (!isWalletConfigured()) {
    return NextResponse.json({ unavailable: true });
  }

  const { token } = await context.params;
  const admin = createAdminClient();
  const { data: member, error } = await admin
    .from("members")
    .select(
      "id, name, stamps, card_token, shops!inner(slug, brand_color, reward_target, reward_label)"
    )
    .eq("card_token", token)
    .single();

  if (error || !member) {
    return NextResponse.json({ error: "الكارت ده مش موجود" }, { status: 404 });
  }

  const shop = Array.isArray(member.shops) ? member.shops[0] : member.shops;

  try {
    const saveUrl = await createSaveWalletUrl({
      memberId: member.id,
      memberName: member.name,
      stamps: member.stamps,
      rewardTarget: shop.reward_target,
      rewardLabel: shop.reward_label,
      cardToken: member.card_token,
      shopSlug: shop.slug,
      brandColor: shop.brand_color,
    });
    if (!saveUrl) {
      return NextResponse.json({ unavailable: true });
    }
    return NextResponse.json({ saveUrl });
  } catch (err) {
    console.error("[Stamp] Wallet save error:", err);
    return NextResponse.json({ unavailable: true });
  }
}
