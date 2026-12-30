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
      "id, name, phone, stamps, points, program, card_token, shops!inner(*)"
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
        wallet_logo_url: (shopRow as { wallet_logo_url?: string | null })
          .wallet_logo_url
          ? String((shopRow as { wallet_logo_url?: string | null }).wallet_logo_url)
          : null,
        wallet_bg_color: shopRow.wallet_bg_color
          ? String(shopRow.wallet_bg_color)
          : null,
        wallet_strip_url: shopRow.wallet_strip_url
          ? String(shopRow.wallet_strip_url)
          : null,
        strip_focus_x:
          shopRow.strip_focus_x != null ? Number(shopRow.strip_focus_x) : null,
        strip_focus_y:
          shopRow.strip_focus_y != null ? Number(shopRow.strip_focus_y) : null,
        strip_zoom:
          shopRow.strip_zoom != null ? Number(shopRow.strip_zoom) : null,
        reward_target: Number(shopRow.reward_target ?? 8) || 8,
        reward_label: String(shopRow.reward_label ?? ""),
        reward_tiers: shopRow.reward_tiers,
        loyalty_mode: shopRow.loyalty_mode ? String(shopRow.loyalty_mode) : null,
        points_target:
          shopRow.points_target != null ? Number(shopRow.points_target) : null,
        latitude:
          (shopRow as { latitude?: number | string | null }).latitude != null
            ? Number((shopRow as { latitude?: number | string | null }).latitude)
            : null,
        longitude:
          (shopRow as { longitude?: number | string | null }).longitude != null
            ? Number((shopRow as { longitude?: number | string | null }).longitude)
            : null,
        card_messages: (shopRow as { card_messages?: unknown }).card_messages,
        hours: (shopRow as { hours?: string | null }).hours
          ? String((shopRow as { hours?: string | null }).hours)
          : null,
        location_message: (shopRow as { location_message?: string | null })
          .location_message
          ? String(
              (shopRow as { location_message?: string | null }).location_message
            )
          : null,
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
