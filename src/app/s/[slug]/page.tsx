import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient, getViewer } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { getMissingEnvVars } from "@/lib/env";
import { SetupScreen } from "@/components/SetupScreen";
import { parseMode, parseEgpPerPoint, parsePointsTarget } from "@/lib/loyalty";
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
  // Four reads of the same shop row, keyed on the same slug: they go together,
  // because a barista waiting at the counter pays for every round trip.
  // Each optional group keeps its own query, so a database without one of the
  // newer columns still opens the screen on the default.
  const [{ data: shop }, { data: shapeRow }, { data: tiersRow }, { data: loyalty }] =
    await Promise.all([
      admin
        .from("shops")
        .select("id, owner_id, name, slug, brand_color, reward_target, reward_label")
        .eq("slug", slug)
        .single(),
      admin
        .from("shops")
        .select("stamp_shape")
        .eq("slug", slug)
        .maybeSingle(),
      admin
        .from("shops")
        .select("reward_tiers")
        .eq("slug", slug)
        .maybeSingle(),
      admin
        .from("shops")
        .select("loyalty_mode, egp_per_point, points_target")
        .eq("slug", slug)
        .maybeSingle(),
    ]);

  if (!shop) {
    notFound();
  }

  const session = await getStaffSession();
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
        rewardTiers: Array.isArray(tiersRow?.reward_tiers)
          ? (tiersRow?.reward_tiers as { at: number; label: string }[])
          : [],
        loyaltyMode: parseMode(loyalty?.loyalty_mode),
        stampShape: shapeRow?.stamp_shape ?? undefined,
        egpPerPoint: parseEgpPerPoint(loyalty?.egp_per_point),
        pointsTarget: parsePointsTarget(loyalty?.points_target),
      }}
      initialAuthenticated={authenticated}
    />
  );
}
