import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  syncPass,
  getPass,
  type PassletMember,
  type PassletShop,
} from "@/lib/passlet";
import { isAppleWalletEnabled } from "@/lib/apple-wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
  if (!token || token.length < 8) {
    return NextResponse.json({ error: "الكارت ده مش موجود" }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: row, error } = await admin
    .from("members")
    .select(
      "id, name, stamps, card_token, created_at, passlet_pass_id, passlet_revision, shops!inner(id, name, slug, brand_color, logo_url, reward_target, reward_label)"
    )
    .eq("card_token", token)
    .single();

  if (error || !row) {
    return NextResponse.json({ error: "الكارت ده مش موجود" }, { status: 404 });
  }

  const shopRaw = Array.isArray(row.shops) ? row.shops[0] : row.shops;
  const member: PassletMember = {
    id: row.id,
    name: row.name,
    stamps: row.stamps,
    card_token: row.card_token,
    created_at: row.created_at,
    passlet_pass_id: row.passlet_pass_id,
    passlet_revision: row.passlet_revision,
  };
  const shop: PassletShop = {
    id: shopRaw.id,
    name: shopRaw.name,
    slug: shopRaw.slug,
    brand_color: shopRaw.brand_color,
    logo_url: shopRaw.logo_url,
    reward_target: shopRaw.reward_target,
    reward_label: shopRaw.reward_label,
  };

  const origin = new URL(request.url).origin;
  const platform = new URL(request.url).searchParams.get("platform") === "google"
    ? "google"
    : "apple";

  if (platform === "apple" && isAppleWalletEnabled()) {
    return redirectNoStore(
      `${origin}/api/wallet/apple/${encodeURIComponent(token)}`,
      307
    );
  }

  try {
    let pass = await syncPass(member, shop);
    console.info("[Passlet] syncPass result", {
      passId: pass.id,
      status: pass.status,
    });

    for (let attempt = 0; attempt < 6; attempt++) {
      if (pass.status !== "QUEUED" && pass.status !== "ISSUING") {
        break;
      }
      await sleep(500);
      pass = await getPass(pass.id);
    }

    const hosted =
      platform === "google" ? pass.hostedLinks?.google : pass.hostedLinks?.apple;
    if (pass.status === "ISSUED" && hosted) {
      return redirectNoStore(hosted, 307);
    }

    // No hosted link for this wallet: say which one is missing on the card
    // instead of bouncing the customer back with nothing to read.
    return redirectNoStore(
      `${origin}/c/${token}?wallet=${platform}-missing`,
      307
    );
  } catch (err) {
    console.error("[Passlet] Wallet route error:", err);
    return redirectNoStore(`${origin}/c/${token}?wallet=error`, 307);
  }
}
