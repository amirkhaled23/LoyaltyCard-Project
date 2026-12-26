import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { NumbersClient, type NumberMember } from "./NumbersClient";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
const RANGE_OPTIONS = [7, 30, 90];
const TWENTY_ONE_DAYS_MS = 21 * DAY_MS;

interface EventRow {
  kind: string;
  created_at: string;
  member_id: string;
}

export default async function NumbersPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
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

  const params = await searchParams;
  const requested = Number(params?.days);
  const rangeDays = RANGE_OPTIONS.includes(requested) ? requested : 7;

  const now = Date.now();
  const currentStart = now - rangeDays * DAY_MS;
  const previousStart = now - 2 * rangeDays * DAY_MS;

  const { data: members } = await supabase
    .from("members")
    .select("id, name, phone, stamps, last_visit_at, created_at")
    .eq("shop_id", shop.id);

  const { data: events } = await supabase
    .from("stamp_events")
    .select("kind, created_at, member_id")
    .eq("shop_id", shop.id)
    .gte("created_at", new Date(previousStart).toISOString())
    .order("created_at", { ascending: false });

  const all = members || [];
  const rows = (events as EventRow[] | null) || [];

  const inWindow = (iso: string, from: number, to: number) => {
    const t = new Date(iso).getTime();
    return t >= from && t < to;
  };

  const countEvents = (from: number, to: number, kind: string) =>
    rows.filter((e) => e.kind === kind && inWindow(e.created_at, from, to)).length;

  const countNewMembers = (from: number, to: number) =>
    all.filter((m) => (m.created_at ? inWindow(m.created_at, from, to) : false)).length;

  const visits = {
    count: countEvents(currentStart, now, "stamp"),
    prev: countEvents(previousStart, currentStart, "stamp"),
  };
  const redeems = {
    count: countEvents(currentStart, now, "redeem"),
    prev: countEvents(previousStart, currentStart, "redeem"),
  };
  const newMembers = {
    count: countNewMembers(currentStart, now),
    prev: countNewMembers(previousStart, currentStart),
  };

  const byId = new Map(all.map((m) => [m.id, m]));
  const visitedIds = Array.from(
    new Set(
      rows
        .filter((e) => e.kind === "stamp" && inWindow(e.created_at, currentStart, now))
        .map((e) => e.member_id)
    )
  );

  const toMember = (id: string): NumberMember | null => {
    const m = byId.get(id);
    if (!m) return null;
    return { id: m.id, name: m.name, phone: m.phone, stamps: m.stamps };
  };

  const visitList = visitedIds
    .map(toMember)
    .filter((m): m is NumberMember => Boolean(m))
    .slice(0, 60);

  const newList: NumberMember[] = all
    .filter((m) => (m.created_at ? inWindow(m.created_at, currentStart, now) : false))
    .map((m) => ({ id: m.id, name: m.name, phone: m.phone, stamps: m.stamps }))
    .slice(0, 60);

  const oneAway: NumberMember[] = all
    .filter((m) => m.stamps === shop.reward_target - 1)
    .map((m) => ({ id: m.id, name: m.name, phone: m.phone, stamps: m.stamps }));

  const lapsed: NumberMember[] = all
    .filter((m) => {
      const ref = m.last_visit_at ?? m.created_at;
      return ref ? now - new Date(ref).getTime() > TWENTY_ONE_DAYS_MS : false;
    })
    .map((m) => ({ id: m.id, name: m.name, phone: m.phone, stamps: m.stamps }));

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-4xl mx-auto space-y-6">
      <AppSubHeader titleEn="Numbers" titleAr="الأرقام" />
      <NumbersClient
        rangeDays={rangeDays}
        rangeOptions={RANGE_OPTIONS}
        visits={visits}
        redeems={redeems}
        newMembers={newMembers}
        oneAwayCount={oneAway.length}
        lists={{
          visits: visitList,
          new: newList,
          one: oneAway,
          lapsed,
        }}
      />
    </main>
  );
}
