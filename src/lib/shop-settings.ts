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

  // Try a single row fetch first (1 round trip instead of 8). Fall back to
  // per-group queries only if an older database is missing an optional column.
  const { data: fullShop, error: fullError } = await supabase
    .from("shops")
    .select("*")
    .eq("id", shop.id)
    .maybeSingle();

  let mergedShop: Record<string, unknown>;
  if (!fullError && fullShop) {
    mergedShop = { ...shop, ...fullShop };
  } else {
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
      supabase.from("shops").select("reward_tiers").eq("id", shop.id).maybeSingle(),
      supabase.from("shops").select("latitude, longitude, radius_meters").eq("id", shop.id).maybeSingle(),
      supabase.from("shops").select("comeback_enabled, comeback_days, comeback_message").eq("id", shop.id).maybeSingle(),
      supabase.from("shops").select("stamp_shape").eq("id", shop.id).maybeSingle(),
      supabase.from("shops").select("logo_shape").eq("id", shop.id).maybeSingle(),
      supabase.from("shops").select("hours").eq("id", shop.id).maybeSingle(),
      supabase.from("shops").select("passlet_template_id").eq("id", shop.id).maybeSingle(),
      supabase.from("shops").select("loyalty_mode, egp_per_point, points_target").eq("id", shop.id).maybeSingle(),
    ]);
    mergedShop = {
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
    };
  }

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
      reward_tiers: (mergedShop.reward_tiers as unknown) ?? null,
      latitude: (mergedShop.latitude as number | string | null) ?? null,
      longitude: (mergedShop.longitude as number | string | null) ?? null,
      radius_meters: (mergedShop.radius_meters as number | string | null) ?? null,
      comeback_enabled: (mergedShop.comeback_enabled as boolean | null) ?? null,
      comeback_days: (mergedShop.comeback_days as number | string | null) ?? null,
      comeback_message: (mergedShop.comeback_message as string | null) ?? null,
      stamp_shape: (mergedShop.stamp_shape as string | null) ?? null,
      hours: (mergedShop.hours as string | null) ?? null,
      logo_shape: (mergedShop.logo_shape as string | null) ?? null,
      passlet_template_id: (mergedShop.passlet_template_id as string | null) ?? null,
      loyalty_mode: (mergedShop.loyalty_mode as string | null) ?? null,
      egp_per_point:
        mergedShop.egp_per_point !== null && mergedShop.egp_per_point !== undefined
          ? Number(mergedShop.egp_per_point)
          : null,
      points_target:
        mergedShop.points_target !== null && mergedShop.points_target !== undefined
          ? Number(mergedShop.points_target)
          : null,
      wallet_bg_color: (mergedShop.wallet_bg_color as string | null) ?? null,
      wallet_fg_color: (mergedShop.wallet_fg_color as string | null) ?? null,
      wallet_label_color: (mergedShop.wallet_label_color as string | null) ?? null,
      wallet_strip_url: (mergedShop.wallet_strip_url as string | null) ?? null,
      wallet_logo_url: (mergedShop.wallet_logo_url as string | null) ?? null,
      strip_focus_x: (mergedShop.strip_focus_x as number | null) ?? null,
      strip_focus_y: (mergedShop.strip_focus_y as number | null) ?? null,
      strip_zoom: (mergedShop.strip_zoom as number | null) ?? null,
      card_messages: (mergedShop.card_messages as unknown) ?? null,
    },
    previewQrSvg,
  };
}
