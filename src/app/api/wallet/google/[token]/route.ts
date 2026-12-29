import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  createGoogleWalletSaveUrl,
  isGoogleWalletEnabled,
} from "@/lib/google-wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectNoStore(url: string | URL, status = 307): NextResponse {
  const res = NextResponse.redirect(url, status);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const origin = new URL(request.url).origin;

  if (!token || token.length < 8) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  if (!isGoogleWalletEnabled()) {
    return redirectNoStore(`${origin}/c/${encodeURIComponent(token)}?wallet=google-missing`);
  }

  const admin = createAdminClient();
  const { data: row, error } = await admin
    .from("members")
    .select(
      "id, name, phone, stamps, points, program, card_token, shops!inner(id, name, slug, brand_color, logo_url, reward_target, reward_label, reward_tiers, loyalty_mode, points_target)"
    )
    .eq("card_token", token)
    .single();

  if (error || !row) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  const shopRow = Array.isArray(row.shops) ? row.shops[0] : row.shops;

  try {
    const saveUrl = await createGoogleWalletSaveUrl(
      {
        id: String(row.id),
        name: String(row.name),
        phone: row.phone ? String(row.phone) : null,
        stamps: Number(row.stamps ?? 0) || 0,
        points: Number(row.points ?? 0) || 0,
        program: row.program ? String(row.program) : null,
        card_token: String(row.card_token),
      },
      {
        id: String(shopRow.id),
        name: String(shopRow.name),
        slug: String(shopRow.slug),
        brand_color: shopRow.brand_color ? String(shopRow.brand_color) : null,
        logo_url: shopRow.logo_url ? String(shopRow.logo_url) : null,
        reward_target: Number(shopRow.reward_target ?? 8) || 8,
        reward_label: String(shopRow.reward_label ?? ""),
        reward_tiers: shopRow.reward_tiers,
        loyalty_mode: shopRow.loyalty_mode ? String(shopRow.loyalty_mode) : null,
        points_target:
          shopRow.points_target != null ? Number(shopRow.points_target) : null,
      }
    );

    if (!saveUrl) {
      return redirectNoStore(`${origin}/c/${encodeURIComponent(token)}?wallet=google-missing`);
    }

    return redirectNoStore(saveUrl, 307);
  } catch (err) {
    console.error(
      "[Seal Google Wallet] Save link error:",
      err instanceof Error ? err.message : String(err)
    );
    return redirectNoStore(`${origin}/c/${encodeURIComponent(token)}?wallet=error`);
  }
}
