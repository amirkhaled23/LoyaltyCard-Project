import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { MessagesClient } from "./MessagesClient";
import { Composer } from "./Composer";
import { SettingsForm } from "../settings/SettingsForm";
import { loadShopSettings } from "@/lib/shop-settings";
import { shopUnit } from "@/lib/loyalty";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const supabase = await createClient();
  const viewer = await getViewer(supabase);

  if (!viewer) redirect("/login");

  const loaded = await loadShopSettings(supabase, viewer.id);
  if (!loaded) redirect("/onboarding");
  const shop = loaded.shop;

  const unit = shopUnit(shop);

  const { data: members } = await supabase
    .from("members")
    .select("id, name, phone, stamps, points, last_visit_at, created_at")
    .eq("shop_id", shop.id)
    .order("last_visit_at", { ascending: false, nullsFirst: false });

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

      <MessagesClient
        members={members || []}
        shopName={shop.name}
        rewardTarget={unit.target}
        rewardLabel={shop.reward_label}
        unit={unit.unit}
      />
    </main>
  );
}
