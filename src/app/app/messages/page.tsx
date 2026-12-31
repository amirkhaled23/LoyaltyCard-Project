import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { getViewerShop } from "@/lib/viewer-shop";
import { AppSubHeader } from "@/components/AppSubHeader";
import { MessagesClient } from "./MessagesClient";
import { Composer } from "./Composer";
import { ComebackDueCard, type DueMemberItem } from "./ComebackDueCard";
import { SettingsForm } from "../settings/SettingsForm";
import { loadShopSettings } from "@/lib/shop-settings";
import { shopUnit } from "@/lib/loyalty";
import { getSiteUrl } from "@/lib/env";
import { isGoogleWalletEnabled } from "@/lib/google-wallet";
import { isAppleWalletEnabled } from "@/lib/apple-wallet";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
const COOLDOWN_MS = 45 * DAY_MS;

type MessageMemberRow = {
  id: string;
  name: string;
  phone: string;
  stamps: number;
  points: number | null;
  last_visit_at: string | null;
  created_at: string | null;
  comeback_nudged_at?: string | null;
  card_token?: string | null;
};

export default async function MessagesPage() {
  const supabase = await createClient();
  const viewer = await getViewer();

  if (!viewer) redirect("/login");

  // The shop id is already in this request's cache from the layout, so the
  // settings read and the roster read can go out together instead of one after
  // the other.
  const shopRow = await getViewerShop(viewer.id);
  if (!shopRow) redirect("/onboarding");

  const [loaded, { data: fullMembers, error: fullErr }] = await Promise.all([
    loadShopSettings(supabase, viewer.id),
    supabase
      .from("members")
      .select(
        "id, name, phone, stamps, points, last_visit_at, created_at, comeback_nudged_at, card_token"
      )
      .eq("shop_id", shopRow.id)
      .order("last_visit_at", { ascending: false, nullsFirst: false }),
  ]);
  if (!loaded) redirect("/onboarding");
  const shop = loaded.shop;

  const unit = shopUnit(shop);

  let members = (fullMembers as MessageMemberRow[] | null) || [];
  if (fullErr) {
    const { data: fallbackMembers } = await supabase
      .from("members")
      .select("id, name, phone, stamps, points, last_visit_at, created_at, card_token")
      .eq("shop_id", shop.id)
      .order("last_visit_at", { ascending: false, nullsFirst: false });
    members = (fallbackMembers as MessageMemberRow[] | null) || [];
  }

  const walletsReady = isGoogleWalletEnabled() || isAppleWalletEnabled();
  const daysThreshold =
    Number(shop.comeback_days) > 0 ? Number(shop.comeback_days) : 21;
  const now = Date.now();
  const dueMembers: DueMemberItem[] = members
    .map((m) => {
      const ref = m.last_visit_at || m.created_at;
      if (!ref) return null;
      const lastMs = new Date(ref).getTime();
      if (!Number.isFinite(lastMs)) return null;
      const daysAway = Math.floor((now - lastMs) / DAY_MS);
      if (daysAway < daysThreshold) return null;
      if (
        m.comeback_nudged_at &&
        now - new Date(m.comeback_nudged_at).getTime() < COOLDOWN_MS
      ) {
        return null;
      }
      return {
        id: m.id,
        name: m.name || "—",
        daysAway,
        hasWalletPass: walletsReady,
      };
    })
    .filter((item): item is DueMemberItem => Boolean(item))
    .sort((a, b) => b.daysAway - a.daysAway);

  return (
    <main className="min-h-dvh px-5 py-6 md:px-8 max-w-[980px] mx-auto space-y-6">
      <AppSubHeader titleEn="Messages" titleAr="الرسائل" />

      {/* Write and send first: the page that sends leads with the act of
          sending, then keeps the roster below as the record. */}
      <Composer shopName={shop.name} />

      {/* The come-back message lives here now: this is the page that sends. */}
      <SettingsForm
        section="messages"
        shop={shop}
        ownerEmail={viewer.email || ""}
      />

      <ComebackDueCard
        shopName={shop.name}
        daysThreshold={daysThreshold}
        template={shop.comeback_message ? String(shop.comeback_message) : null}
        dueMembers={dueMembers}
      />

      <MessagesClient
        members={members}
        shopName={shop.name}
        rewardTarget={unit.target}
        rewardLabel={shop.reward_label}
        unit={unit.unit}
        siteUrl={getSiteUrl()}
      />
    </main>
  );
}
