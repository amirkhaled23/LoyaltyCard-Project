import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { SettingsForm } from "./SettingsForm";
import { SettingsQuickLinks } from "./SettingsQuickLinks";
import { getSiteUrl } from "@/lib/env";
import { buildJoinUrl } from "@/lib/links";
import { qrSvgFor } from "@/lib/qr-svg";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const viewer = await getViewer(supabase);

  if (!viewer) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select("id, slug, name, brand_color, logo_url, reward_target, reward_label, location_message")
    .eq("owner_id", viewer.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) redirect("/onboarding");

  // The reward ladder and the stamp value live in columns added by a
  // migration. Read them on their own so a database without them still loads.
  const { data: extras } = await supabase
    .from("shops")
    .select("reward_tiers, stamp_value_egp, card_messages")
    .eq("owner_id", viewer.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  // The preview QR is decoration: if drawing it ever fails, the settings page
  // still has to open.
  let previewQrSvg: string | null = null;
  try {
    previewQrSvg = qrSvgFor(buildJoinUrl(getSiteUrl(), String(shop.slug || "")));
  } catch (err) {
    console.error("[settings] preview QR failed:", err);
  }

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-3xl mx-auto space-y-6">
      <AppSubHeader titleEn="Settings" titleAr="الإعدادات" />

      <SettingsQuickLinks slug={shop.slug} />

      <SettingsForm
        previewQrSvg={previewQrSvg}
        shop={{
          ...shop,
          reward_tiers: extras?.reward_tiers ?? null,
          stamp_value_egp: extras?.stamp_value_egp ?? null,
          card_messages: extras?.card_messages ?? null,
        }}
        ownerEmail={viewer.email || ""}
      />
    </main>
  );
}
