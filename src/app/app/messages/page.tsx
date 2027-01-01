import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { getViewerShop } from "@/lib/viewer-shop";
import { AppSubHeader } from "@/components/AppSubHeader";
import { MessagesClient } from "./MessagesClient";
import { Composer } from "./Composer";
import { ComebackDueCard, type DueMemberItem } from "./ComebackDueCard";
import { MessagesHub } from "./MessagesHub";
import { SettingsForm } from "../settings/SettingsForm";
import { loadShopSettings } from "@/lib/shop-settings";
import { shopUnit } from "@/lib/loyalty";
import { getSiteUrl } from "@/lib/env";
import { getDeliverablePassMemberIds } from "@/lib/wallet-notify";
import { parseAutomationRuns } from "@/lib/shop-extras";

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

  const shopRow = await getViewerShop(viewer.id);
  if (!shopRow) redirect("/onboarding");

  const [loaded, { data: fullMembers, error: fullErr }, passSets] = await Promise.all([
    loadShopSettings(supabase, viewer.id),
    supabase
      .from("members")
      .select(
        "id, name, phone, stamps, points, last_visit_at, created_at, comeback_nudged_at, card_token"
      )
      .eq("shop_id", shopRow.id)
      .order("last_visit_at", { ascending: false, nullsFirst: false }),
    getDeliverablePassMemberIds(shopRow.id),
  ]);
  if (!loaded) redirect("/onboarding");
  const shop = loaded.shop;
  const automationRuns = parseAutomationRuns(shop.card_messages);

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
        hasWalletPass: passSets.deliverable.has(m.id),
      };
    })
    .filter((item): item is DueMemberItem => Boolean(item))
    .sort((a, b) => b.daysAway - a.daysAway);

  return (
    <main className="min-h-dvh px-5 py-6 md:px-8 max-w-[980px] mx-auto space-y-5">
      <AppSubHeader titleEn="Marketing & Messages" titleAr="التسويق والرسائل" />

      <MessagesHub
        dueCount={dueMembers.length}
        pushNode={
          <Composer shopName={shop.name} initialAutomationRuns={automationRuns} />
        }
        autoNode={
          <>
            <SettingsForm
              section="messages"
              shop={shop}
              ownerEmail={viewer.email || ""}
              automationRuns={automationRuns}
            />
            <ComebackDueCard
              shopName={shop.name}
              daysThreshold={daysThreshold}
              template={shop.comeback_message ? String(shop.comeback_message) : null}
              dueMembers={dueMembers}
            />
          </>
        }
        whatsappNode={
          <MessagesClient
            members={members}
            shopName={shop.name}
            rewardTarget={unit.target}
            rewardLabel={shop.reward_label}
            unit={unit.unit}
            siteUrl={getSiteUrl()}
          />
        }
      />
    </main>
  );
}
