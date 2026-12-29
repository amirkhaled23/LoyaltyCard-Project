import { logoRadius, parseLogoShape } from "@/lib/logo-shape";
import { redirect } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { createClient, getViewer } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/env";
import { buildJoinUrl, assertCleanUrl } from "@/lib/links";
import { PrintButton } from "./PrintButton";
import { QrActions } from "./QrActions";

export const dynamic = "force-dynamic";

/**
 * The sheet a shop prints and puts on the counter, so it is written in English
 * only whatever language the dashboard is set to. One code, one instruction,
 * the shop's own mark on it.
 */
export default async function QrPrintPage() {
  const supabase = await createClient();
  const viewer = await getViewer();

  if (!viewer) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, slug, logo_url, brand_color, logo_shape")
    .eq("owner_id", viewer.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) redirect("/onboarding");

  const brand = /^#[0-9a-fA-F]{6}$/.test(shop.brand_color || "")
    ? (shop.brand_color as string)
    : "#A8532A";

  // Trim the base URL at the source, then prove the printed link is clean.
  const joinUrl = buildJoinUrl(getSiteUrl(), shop.slug);
  assertCleanUrl(joinUrl);

  const qrSvg = await QRCode.toString(joinUrl, {
    type: "svg",
    margin: 0,
    width: 240,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });

  const qrPng = await QRCode.toDataURL(joinUrl, {
    type: "image/png",
    margin: 2,
    width: 1024,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });

  const initial = (shop.name || "?").trim().charAt(0);

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-[620px] mx-auto space-y-5">
      <header className="no-print flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/app/analytics"
            className="h-11 px-3.5 inline-flex items-center rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
          >
            ← Back
          </Link>
          <h1 className="font-display text-[20px] font-bold text-[#1C1917]">Counter QR</h1>
        </div>
        <PrintButton />
      </header>

      {/* The printed sheet. */}
      <section className="print-only-sheet bg-white rounded-[18px] border border-[#EAE4DC] overflow-hidden">
        <div style={{ height: 5, backgroundColor: brand }} />
        <div className="px-10 pt-9 pb-10 text-center">
          <div className="flex items-center justify-center gap-3">
            {shop.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shop.logo_url}
                alt={shop.name}
                className="w-11 h-11 object-contain border border-[#EAE4DC]"
                style={{ borderRadius: logoRadius(parseLogoShape(shop.logo_shape), 44) }}
              />
            ) : (
              <span
                className="w-11 h-11 inline-flex items-center justify-center text-[16px] font-semibold text-white"
                style={{
                  backgroundColor: brand,
                  borderRadius: logoRadius(parseLogoShape(shop.logo_shape), 44),
                }}
              >
                {initial}
              </span>
            )}
            <p className="text-[13px] font-semibold tracking-[0.12em] uppercase text-[#57534E]">
              {shop.name}
            </p>
          </div>

          <h2 className="font-display mt-7 text-[36px] leading-[1.1] font-bold text-[#1C1917]">
            Scan to join
          </h2>
          <p className="mt-2 text-[14px] text-[#57534E]">
            Point your camera at the code. Your card is ready in ten seconds.
          </p>

          <div
            className="mx-auto mt-7 w-[240px] h-[240px] p-3 border border-[#EAE4DC] rounded-[10px]"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />

          <p className="mt-6 text-[12px] font-semibold tracking-[0.14em] uppercase text-[#57534E]">
            No app to download
          </p>
          <p className="mt-1.5 text-[11px] text-[#57534E] font-mono break-all" dir="ltr">
            {joinUrl}
          </p>
        </div>
      </section>

      <QrActions
        joinUrl={joinUrl}
        staffUrl={`${getSiteUrl()}/s/${shop.slug}`}
        shopName={shop.name}
        pngDataUrl={qrPng}
        fileName={`stamp-qr-${shop.slug}.png`}
      />
    </main>
  );
}
