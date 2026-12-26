import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMissingEnvVars } from "@/lib/env";
import { SetupScreen } from "@/components/SetupScreen";
import { DashboardClient } from "@/components/DashboardClient";
import { getShopSubscription } from "@/lib/billing";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const missing = getMissingEnvVars();
  if (missing.length > 0) {
    return <SetupScreen missing={missing} />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: shop } = await supabase
    .from("shops")
    .select(
      "id, name, slug, reward_target, plan_id, subscription_status, trial_ends_at, paid_until, created_at"
    )
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) {
    redirect("/onboarding");
  }

  const subscription = getShopSubscription(shop);

  const { data: members } = await supabase
    .from("members")
    .select("id, name, phone, phone_last4, stamps, last_visit_at, created_at")
    .eq("shop_id", shop.id)
    .order("last_visit_at", { ascending: false, nullsFirst: false });

  const allMembers = members || [];
  const now = Date.now();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const twentyOneDaysMs = 21 * 24 * 60 * 60 * 1000;

  const visitsToday = allMembers.filter(
    (m) => m.last_visit_at && new Date(m.last_visit_at) >= todayStart
  ).length;

  const lapsed = allMembers
    .filter((m) => {
      const lastActivity = m.last_visit_at ?? m.created_at;
      if (!lastActivity) return false;
      return now - new Date(lastActivity).getTime() > twentyOneDaysMs;
    })
    .sort((a, b) => {
      const ta = a.last_visit_at ? new Date(a.last_visit_at).getTime() : 0;
      const tb = b.last_visit_at ? new Date(b.last_visit_at).getTime() : 0;
      return tb - ta;
    });

  const weeklyVisits = Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date(todayStart);
    d.setDate(d.getDate() - (6 - idx));
    const nextD = new Date(d);
    nextD.setDate(nextD.getDate() + 1);
    const count = allMembers.filter((m) => {
      if (!m.last_visit_at) return false;
      const t = new Date(m.last_visit_at);
      return t >= d && t < nextD;
    }).length;
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    return { label, count };
  });

  return (
    <DashboardClient
      shopName={shop.name}
      shopSlug={shop.slug}
      subscription={subscription}
      totalMembers={allMembers.length}
      visitsToday={visitsToday}
      lapsed={lapsed}
      weeklyVisits={weeklyVisits}
      now={now}
    />
  );
}
