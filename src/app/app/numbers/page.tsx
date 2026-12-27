import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { NumbersClient, type NumberRow } from "./NumbersClient";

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
  const viewer = await getViewer(supabase);

  if (!viewer) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select("id, reward_target")
    .eq("owner_id", viewer.id)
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
    .select("id, name, phone, stamps, last_visit_at, created_at, comeback_nudged_at")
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

  // Every list is one row per thing that happened, with when it happened, so a
  // card that says "12 visits" opens the twelve visits rather than a deduped
  // crowd of names.
  const eventList = (kind: string): NumberRow[] =>
    rows
      .filter((e) => e.kind === kind && inWindow(e.created_at, currentStart, now))
      .map((e, index) => {
        const m = byId.get(e.member_id);
        return {
          key: `${kind}-${index}`,
          name: m?.name || "",
          phone: m?.phone || null,
          stamps: m?.stamps ?? 0,
          when: e.created_at,
        };
      })
      .slice(0, 80);

  const memberList = (
    predicate: (m: (typeof all)[number]) => boolean,
    prefix: string
  ): NumberRow[] =>
    all
      .filter(predicate)
      .map((m) => ({
        key: `${prefix}-${m.id}`,
        name: m.name || "",
        phone: m.phone || null,
        stamps: m.stamps,
        when: prefix === "new" ? m.created_at : null,
      }))
      .slice(0, 80);

  const visitList = eventList("stamp");
  const redeemList = eventList("redeem");
  const newList = memberList(
    (m) => (m.created_at ? inWindow(m.created_at, currentStart, now) : false),
    "new"
  );
  const oneAway = memberList(
    (m) => m.stamps === shop.reward_target - 1,
    "one"
  );
  // Nudged, then walked back in: the only number that says the come-back
  // message worked.
  const cameBack = all.filter((m) => {
    if (!m.comeback_nudged_at || !m.last_visit_at) return false;
    return new Date(m.last_visit_at).getTime() > new Date(m.comeback_nudged_at).getTime();
  });
  const cameBackList = memberList(
    (m) => cameBack.some((c) => c.id === m.id),
    "back"
  );
  const lapsed = memberList((m) => {
    const ref = m.last_visit_at ?? m.created_at;
    return ref ? now - new Date(ref).getTime() > TWENTY_ONE_DAYS_MS : false;
  }, "lapsed");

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
        cameBackCount={cameBack.length}
        lists={{
          visits: visitList,
          redeem: redeemList,
          new: newList,
          one: oneAway,
          lapsed,
          back: cameBackList,
        }}
      />
    </main>
  );
}
