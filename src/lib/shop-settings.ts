import { createClient } from "@/lib/supabase/server";
import { getViewerShop } from "@/lib/viewer-shop";
import { getSiteUrl } from "@/lib/env";
import { buildJoinUrl } from "@/lib/links";
import { qrSvgFor } from "@/lib/qr-svg";

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * Everything the Programs, Messages and Settings pages need about one shop.
 *
 * Each optional group is read on its own query: one missing column must not
 * blank the rest, which is how a shop's ladder once loaded empty and then saved
 * itself away.
 */
export async function loadShopSettings(supabase: Client, ownerId: string) {
  // The shop row itself comes from the per-request cache the layout already
  // filled, so the page and the layout share one read.
  const shop = await getViewerShop(ownerId);
  if (!shop) return null;

  // The optional groups were nine separate round trips, one after another, and
  // that queue was most of the time a page took to open. They are independent
  // reads of the same row, so they go together: one round trip instead of nine.
  const [
    { data: rewardExtras },
    { data: locationExtras },
    { data: comebackExtras },
    { data: shapeExtras },
    { data: logoShapeExtras },
    { data: hoursExtras },
    { data: templateExtras },
    { data: loyaltyExtras },
  ] = await Promise.all([
    supabase
      .from("shops")
      .select("reward_tiers")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("shops")
      .select("latitude, longitude, radius_meters")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("shops")
      .select("comeback_enabled, comeback_days, comeback_message")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("shops")
      .select("stamp_shape")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("shops")
      .select("logo_shape")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("shops")
      .select("hours")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("shops")
      .select("passlet_template_id")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("shops")
      .select("loyalty_mode, egp_per_point, points_target")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  // The preview QR is decoration: if drawing it ever fails, the page still has
  // to open.
  let previewQrSvg: string | null = null;
  try {
    previewQrSvg = qrSvgFor(buildJoinUrl(getSiteUrl(), String(shop.slug || "")));
  } catch (err) {
    console.error("[shop settings] preview QR failed:", err);
  }

  return {
    shop: {
      ...shop,
      reward_tiers: rewardExtras?.reward_tiers ?? null,
      latitude: locationExtras?.latitude ?? null,
      longitude: locationExtras?.longitude ?? null,
      radius_meters: locationExtras?.radius_meters ?? null,
      comeback_enabled: comebackExtras?.comeback_enabled ?? null,
      comeback_days: comebackExtras?.comeback_days ?? null,
      comeback_message: comebackExtras?.comeback_message ?? null,
      stamp_shape: shapeExtras?.stamp_shape ?? null,
      hours: hoursExtras?.hours ?? null,
      logo_shape: logoShapeExtras?.logo_shape ?? null,
      passlet_template_id: templateExtras?.passlet_template_id ?? null,
      loyalty_mode: loyaltyExtras?.loyalty_mode ?? null,
      egp_per_point: loyaltyExtras?.egp_per_point ?? null,
      points_target: loyaltyExtras?.points_target ?? null,
    },
    previewQrSvg,
  };
}
