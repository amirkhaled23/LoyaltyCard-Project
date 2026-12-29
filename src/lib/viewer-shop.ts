import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * The columns this read selects, typed the way the rest of the app already uses
 * them: the shop's name, slug and colour are always there, the subscription
 * dates are optional, and the newer optional columns stay in loadShopSettings.
 */
export interface ViewerShopRow {
  id: string;
  slug: string;
  name: string;
  brand_color: string;
  logo_url: string | null;
  reward_target: number;
  reward_label: string;
  loyalty_mode?: string | null;
  points_target?: number | null;
  egp_per_point?: number | null;
  location_message: string | null;
  plan_id: string | null;
  subscription_status: string | null;
  trial_ends_at: string | null;
  paid_until: string | null;
  created_at: string;
}

const COLUMNS =
  "id, slug, name, brand_color, logo_url, reward_target, reward_label, loyalty_mode, points_target, egp_per_point, location_message, plan_id, subscription_status, trial_ends_at, paid_until, created_at";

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
    return (data as unknown as ViewerShopRow | null) ?? null;
  }
);
