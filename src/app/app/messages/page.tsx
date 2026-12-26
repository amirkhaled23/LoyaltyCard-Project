import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { MessagesClient } from "./MessagesClient";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, reward_target, reward_label")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) redirect("/onboarding");

  const { data: members } = await supabase
    .from("members")
    .select("id, name, phone, stamps, last_visit_at, created_at")
    .eq("shop_id", shop.id)
    .order("last_visit_at", { ascending: false, nullsFirst: false });

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-4xl mx-auto space-y-6">
      <AppSubHeader titleEn="Messages" titleAr="رسائل الأعضاء" />
      <MessagesClient
        members={members || []}
        shopName={shop.name}
        rewardTarget={shop.reward_target}
        rewardLabel={shop.reward_label}
      />
    </main>
  );
}
