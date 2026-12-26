import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { MembersClient } from "./MembersClient";

export const dynamic = "force-dynamic";

export default async function MembersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, reward_target")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) redirect("/onboarding");

  const { data: members } = await supabase
    .from("members")
    .select("id, name, phone, phone_last4, stamps, last_visit_at")
    .eq("shop_id", shop.id)
    .order("last_visit_at", { ascending: false, nullsFirst: false });

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-4xl mx-auto space-y-6">
      <AppSubHeader titleEn="Members" titleAr="الأعضاء" />

      <MembersClient
        members={members || []}
        rewardTarget={shop.reward_target}
      />
    </main>
  );
}
