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

  // These live in columns added by migrations, and each group is read on its
  // own: one missing column must not take the others down with it, which is how
  // a shop's ladder once loaded blank and then saved itself away.
  const { data: rewardExtras } = await supabase
    .from("shops")
    .select("reward_tiers, stamp_value_egp")
    .eq("owner_id", viewer.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  // Its own query, for the same reason: a shop whose database has not run the
  // location migration must still load its ladder and money line.
  const { data: locationExtras } = await supabase
    .from("shops")
    .select("latitude, longitude, radius_meters")
    .eq("owner_id", viewer.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const { data: comebackExtras } = await supabase
    .from("shops")
    .select("comeback_enabled, comeback_days, comeback_message")
    .eq("owner_id", viewer.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  // The loyalty programme columns, on their own for the same reason.
  const { data: loyaltyExtras } = await supabase
    .from("shops")
    .select("loyalty_mode, egp_per_point, points_target")
    .eq("owner_id", viewer.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const { data: templateExtras } = await supabase
    .from("shops")
    .select("passlet_template_id")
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
          reward_tiers: rewardExtras?.reward_tiers ?? null,
          stamp_value_egp: rewardExtras?.stamp_value_egp ?? null,
          latitude: locationExtras?.latitude ?? null,
          longitude: locationExtras?.longitude ?? null,
          radius_meters: locationExtras?.radius_meters ?? null,
          comeback_enabled: comebackExtras?.comeback_enabled ?? null,
          comeback_days: comebackExtras?.comeback_days ?? null,
          comeback_message: comebackExtras?.comeback_message ?? null,
          passlet_template_id: templateExtras?.passlet_template_id ?? null,
          loyalty_mode: loyaltyExtras?.loyalty_mode ?? null,
          egp_per_point: loyaltyExtras?.egp_per_point ?? null,
          points_target: loyaltyExtras?.points_target ?? null,
        }}
        ownerEmail={viewer.email || ""}
      />
    </main>
  );
}
