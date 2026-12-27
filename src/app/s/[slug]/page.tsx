import { notFound } from "next/navigation";
import { createAdminClient, createClient, getViewer } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { getMissingEnvVars } from "@/lib/env";
import { SetupScreen } from "@/components/SetupScreen";
import { parseMode, parseEgpPerPoint, parsePointsTarget } from "@/lib/loyalty";
import { StaffClient } from "./StaffClient";

export const dynamic = "force-dynamic";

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
  const { data: shop } = await admin
    .from("shops")
    .select("id, owner_id, name, slug, brand_color, reward_target, reward_label")
    .eq("slug", slug)
    .single();

  if (!shop) {
    notFound();
  }

  // The shop's stamp shape. Its own query: a database without that column
  // still opens the staff screen, on the default shape.
  const { data: shapeRow } = await admin
    .from("shops")
    .select("stamp_shape")
    .eq("id", shop.id)
    .maybeSingle();

  // The ladder, on its own query for the same reason: a database without the
  // column still opens the staff screen, with the reward name alone.
  const { data: tiersRow } = await admin
    .from("shops")
    .select("reward_tiers")
    .eq("id", shop.id)
    .maybeSingle();

  // How this shop's members earn. Its own query: a database without the points
  // migration still opens the staff screen, on stamps.
  const { data: loyalty } = await admin
    .from("shops")
    .select("loyalty_mode, egp_per_point, points_target")
    .eq("id", shop.id)
    .maybeSingle();

  const session = await getStaffSession();
  let authenticated = session?.shopId === shop.id;

  if (!authenticated) {
    const supabase = await createClient();
    const viewer = await getViewer(supabase);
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
