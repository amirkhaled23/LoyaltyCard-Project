import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { renderIconPng } from "@/lib/icon-png";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_SIZES = [180, 192, 512];

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string; size: string }> }
) {
  const { slug, size } = await context.params;
  const px = Number(size);

  if (!ALLOWED_SIZES.includes(px)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("brand_color")
    .eq("slug", slug)
    .maybeSingle();

  if (!shop) {
    return new NextResponse("Not found", { status: 404 });
  }

  const maskable = new URL(request.url).searchParams.get("maskable") === "1";
  const png = renderIconPng(px, shop.brand_color || "#A8532A", maskable);

  return new NextResponse(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(png.length),
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
