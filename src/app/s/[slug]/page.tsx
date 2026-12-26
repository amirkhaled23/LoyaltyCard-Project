import { notFound } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { getMissingEnvVars } from "@/lib/env";
import { SetupScreen } from "@/components/SetupScreen";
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

  const session = await getStaffSession();
  let authenticated = session?.shopId === shop.id;

  if (!authenticated) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user?.id && user.id === shop.owner_id) {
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
      }}
      initialAuthenticated={authenticated}
    />
  );
}
