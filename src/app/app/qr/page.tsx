import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/env";
import { buildJoinUrl, assertCleanUrl } from "@/lib/links";
import { AppSubHeader } from "@/components/AppSubHeader";
import { PrintButton } from "./PrintButton";
import { QrActions } from "./QrActions";

export const dynamic = "force-dynamic";

export default async function QrPrintPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, slug, logo_url")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) redirect("/onboarding");

  // Trim the base URL at the source, then prove the printed link is clean.
  const joinUrl = buildJoinUrl(getSiteUrl(), shop.slug);
  assertCleanUrl(joinUrl);

  const qrSvg = await QRCode.toString(joinUrl, {
    type: "svg",
    margin: 1,
    width: 227, // ~60mm at 96dpi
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

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-2xl mx-auto space-y-6">
      <AppSubHeader
        titleEn="Print QR"
        titleAr="اطبع الكود"
        rightSlot={<PrintButton />}
      />

      <section className="print-only-sheet bg-white rounded-[22px] p-10 border border-[#EAE4DC] text-center space-y-6">
        <div className="flex flex-col items-center gap-3">
          {shop.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shop.logo_url}
              alt={shop.name}
              className="w-14 h-14 rounded-full object-cover border border-[#EAE4DC]"
            />
          )}
          <p className="text-[18px] font-semibold text-[#1C1917]">
            {shop.name}
          </p>
        </div>

        <h1 className="font-display text-[32px] font-bold text-[#1C1917]">
          خد كارتك
        </h1>

        <div
          className="mx-auto w-[227px] h-[227px] flex items-center justify-center"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />

        <p className="text-[16px] text-[#57534E]">
          صوّر الكود بكاميرا موبايلك، وخد كارتك في ثانية
        </p>
        <p className="text-[12px] text-[#57534E] font-mono break-all" dir="ltr">
          {joinUrl}
        </p>
      </section>

      <QrActions
        joinUrl={joinUrl}
        pngDataUrl={qrPng}
        fileName={`stamp-qr-${shop.slug}.png`}
      />
    </main>
  );
}
