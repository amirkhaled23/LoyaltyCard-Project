import { createClient } from "@/lib/supabase/server";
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
  const { data: shop } = await supabase
    .from("shops")
    .select(
      "id, slug, name, brand_color, logo_url, reward_target, reward_label, location_message"
    )
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) return null;

  const { data: rewardExtras } = await supabase
    .from("shops")
    .select("reward_tiers")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const { data: locationExtras } = await supabase
    .from("shops")
    .select("latitude, longitude, radius_meters")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const { data: comebackExtras } = await supabase
    .from("shops")
    .select("comeback_enabled, comeback_days, comeback_message")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  // Its own query: a database without the stamp_shape column still loads the
  // settings, on the default shape.
  const { data: shapeExtras } = await supabase
    .from("shops")
    .select("stamp_shape")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  // Its own query, like the shape: a database without this column still loads
  // the settings, on the default outline.
  const { data: logoShapeExtras } = await supabase
    .from("shops")
    .select("logo_shape")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  // Its own query, like the shape: the opening hours are new, and a database
  // without the column still loads the rest of the settings.
  const { data: hoursExtras } = await supabase
    .from("shops")
    .select("hours")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const { data: templateExtras } = await supabase
    .from("shops")
    .select("passlet_template_id")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const { data: loyaltyExtras } = await supabase
    .from("shops")
    .select("loyalty_mode, egp_per_point, points_target")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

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
