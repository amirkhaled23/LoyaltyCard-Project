import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { getViewerShop } from "@/lib/viewer-shop";

export const dynamic = "force-dynamic";

/**
 * The staff screen has its own entry in the navigation, but the screen itself
 * lives at /s/<slug> so a barista can keep it open on a tablet. This route is
 * only the door: it finds the owner's shop and sends them there.
 */
export default async function StaffEntryPage() {
  const supabase = await createClient();
  const viewer = await getViewer(supabase);

  if (!viewer) redirect("/login");

  const shop = await getViewerShop(viewer.id);

  if (!shop?.slug) redirect("/onboarding");

  redirect(`/s/${shop.slug}`);
}
