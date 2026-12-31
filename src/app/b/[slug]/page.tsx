import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { parseMode, parsePointsTarget } from "@/lib/loyalty";
import { parseShopBranches, parseShopGrowth } from "@/lib/shop-extras";
import { BioLinkClient } from "./BioLinkClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("name")
    .eq("slug", slug)
    .maybeSingle();
  return {
    title: shop?.name ? `${shop.name} — Seal` : "Seal Bio Link",
    description: shop?.name
      ? `كارت الولاء والمنيو والفروع والتواصل السريع مع ${shop.name}`
      : undefined,
  };
}

export default async function BioLinkPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select(
      "id, name, slug, brand_color, logo_url, logo_shape, reward_target, reward_label, loyalty_mode, points_target, hours, location_message, latitude, longitude, radius_meters, card_messages"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!shop) {
    notFound();
  }

  const mode = parseMode(shop.loyalty_mode);
  const unit: "stamps" | "points" = mode === "points" ? "points" : "stamps";
  const target =
    unit === "points"
      ? parsePointsTarget(shop.points_target)
      : Math.max(1, Number(shop.reward_target ?? 8) || 8);

  const growth = parseShopGrowth(shop.card_messages, unit);
  const branches = parseShopBranches({
    card_messages: shop.card_messages,
    latitude: shop.latitude,
    longitude: shop.longitude,
    radius_meters: shop.radius_meters,
    name: shop.name,
  });

  return (
    <BioLinkClient
      shop={{
        name: shop.name,
        slug: shop.slug,
        brand_color: shop.brand_color || "#A8532A",
        logo_url: shop.logo_url || null,
        logo_shape: shop.logo_shape || null,
        reward_label: shop.reward_label || "",
        hours: shop.hours || null,
        address: shop.location_message || null,
      }}
      growth={growth}
      branches={branches}
      unit={unit}
      target={target}
      initialLang="ar"
    />
  );
}
