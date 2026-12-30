import QRCode from "qrcode";
import { createAdminClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/env";
import { buildJoinUrl, assertCleanUrl } from "@/lib/links";

export const dynamic = "force-dynamic";

/**
 * The printable PNG for a shop's join code, built when the owner asks for it.
 *
 * It used to be built inside the Print QR page and shipped as a data URL in the
 * page itself, which meant a 1024px render and a few tens of kilobytes of base64
 * on every visit to a page whose job is to show a sheet of paper. Nothing about
 * the file changed: same code, same size, same name.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("slug")
    .eq("slug", slug)
    .maybeSingle();

  if (!shop) {
    return new Response("Not found", { status: 404 });
  }

  const joinUrl = buildJoinUrl(getSiteUrl(), shop.slug);
  assertCleanUrl(joinUrl);

  const png = await QRCode.toBuffer(joinUrl, {
    type: "png",
    margin: 2,
    width: 1024,
    color: { dark: "#000000", light: "#FFFFFF" },
  });

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="seal-qr-${shop.slug}.png"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
