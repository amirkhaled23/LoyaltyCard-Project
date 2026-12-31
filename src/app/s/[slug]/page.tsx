import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient, getViewer } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { getMissingEnvVars } from "@/lib/env";
import { SetupScreen } from "@/components/SetupScreen";
import { parseMode, parseEgpPerPoint, parsePointsTarget } from "@/lib/loyalty";
import { parseHappyHour, parseShopBranches } from "@/lib/shop-extras";
import { StaffClient } from "./StaffClient";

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
    title: shop?.name ? `${shop.name} — Staff` : "Staff Counter — Seal",
    robots: { index: false, follow: false },
  };
}

export default async function StaffPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const missing = getMissingEnvVars();
  if (missing.length > 0) {
    return <SetupScreen missing={missing} />;
  }

  const { slug } = await params;
  const admin = createAdminClient();
  // Single shop read in parallel with the staff cookie check.
  const [{ data: shop }, session] = await Promise.all([
    admin.from("shops").select("*").eq("slug", slug).maybeSingle(),
    getStaffSession(),
  ]);

  if (!shop) {
    notFound();
  }

  let authenticated = session?.shopId === shop.id;

  if (!authenticated) {
    const viewer = await getViewer();
    if (viewer?.id && viewer.id === shop.owner_id) {
      authenticated = true;
    }
  }

  return (
    <StaffClient
      shop={{
        id: shop.id,
        name: shop.name,
        slug: shop.slug,
        brandColor: shop.brand_color || "#A8532A",
        rewardTarget: shop.reward_target,
        rewardLabel: shop.reward_label,
        rewardTiers: Array.isArray(shop.reward_tiers)
          ? (shop.reward_tiers as { at: number; label: string }[])
          : [],
        loyaltyMode: parseMode(shop.loyalty_mode),
        stampShape: shop.stamp_shape ?? undefined,
        egpPerPoint: parseEgpPerPoint(shop.egp_per_point),
        pointsTarget: parsePointsTarget(shop.points_target),
        happyHour: parseHappyHour(shop.card_messages),
        branches: parseShopBranches(shop).map((b) => ({ id: b.id, name: b.name })),
      }}
      initialAuthenticated={authenticated}
    />
  );
}
