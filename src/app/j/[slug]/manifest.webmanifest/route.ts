import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("name, slug, brand_color")
    .eq("slug", slug)
    .maybeSingle();

  if (!shop) {
    return new NextResponse("Not found", { status: 404 });
  }

  const base = getSiteUrl();
  const joinUrl = `${base}/j/${shop.slug}`;
  const icon = (size: number, maskable = false) =>
    `${base}/api/shop-icon/${shop.slug}/${size}${maskable ? "?maskable=1" : ""}`;

  const manifest = {
    name: shop.name,
    short_name: shop.name.length > 12 ? shop.name.slice(0, 12) : shop.name,
    description: `كارت ولاء ${shop.name} — من سيل كاردز`,
    start_url: joinUrl,
    scope: joinUrl,
    display: "standalone",
    orientation: "portrait",
    dir: "rtl",
    lang: "ar",
    background_color: "#FBF8F4",
    theme_color: shop.brand_color || "#A8532A",
    icons: [
      { src: icon(192), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: icon(512), sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: icon(512, true),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };

  return new NextResponse(JSON.stringify(manifest), {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=600",
    },
  });
}
