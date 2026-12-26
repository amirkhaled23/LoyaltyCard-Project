import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { NumbersClient } from "./NumbersClient";

export const dynamic = "force-dynamic";

export default async function NumbersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select("id, reward_target")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) redirect("/onboarding");

  const { data: members } = await supabase
    .from("members")
    .select("id, name, phone, stamps, last_visit_at, created_at")
    .eq("shop_id", shop.id);

  const all = members || [];
  const now = Date.now();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const twentyOneDaysMs = 21 * 24 * 60 * 60 * 1000;

  const visitsWeek = all.filter(
    (m) => m.last_visit_at && now - new Date(m.last_visit_at).getTime() <= sevenDaysMs
  );
  const newWeek = all.filter(
    (m) => m.created_at && now - new Date(m.created_at).getTime() <= sevenDaysMs
  );
  const oneAway = all.filter((m) => m.stamps === shop.reward_target - 1);
  const lapsed = all.filter((m) => {
    const ref = m.last_visit_at ?? m.created_at;
    return ref ? now - new Date(ref).getTime() > twentyOneDaysMs : false;
  });

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-4xl mx-auto space-y-6">
      <AppSubHeader titleEn="Numbers" titleAr="الأرقام" />
      <NumbersClient
        visitsWeek={visitsWeek}
        newWeek={newWeek}
        oneAway={oneAway}
        lapsed={lapsed}
      />
    </main>
  );
}
