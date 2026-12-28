import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * The owner's shop, read once per request.
 *
 * The dashboard layout needs it for the subscription lock and the page needs it
 * for everything else, and before this they each paid their own round trip on
 * every navigation. React's cache() keeps one read for the whole render, so the
 * second ask is free.
 *
 * Only columns that have been in the schema from the start are selected here;
 * the newer, optional ones stay in their own queries in loadShopSettings, so a
 * database missing one of them still opens the page.
 *
 * The database types are not generated in this project, so a selected column
 * arrives untyped, exactly as it did before this read was shared. Keeping the
 * fields loose here keeps every caller behaving the way it did when the same
 * row came straight from supabase.
 */
export interface ViewerShopRow {
  id: string;
  slug: any;
  name: any;
  brand_color: any;
  logo_url: any;
  reward_target: any;
  reward_label: any;
  location_message: any;
  plan_id: any;
  subscription_status: any;
  trial_ends_at: any;
  paid_until: any;
  created_at: any;
}

const COLUMNS =
  "id, slug, name, brand_color, logo_url, reward_target, reward_label, location_message, plan_id, subscription_status, trial_ends_at, paid_until, created_at";

export const getViewerShop = cache(
  async (ownerId: string): Promise<ViewerShopRow | null> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("shops")
      .select(COLUMNS)
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    return (data as ViewerShopRow | null) ?? null;
  }
);
