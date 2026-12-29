/**
 * The shop's own history, read as numbers over a range the owner picks: who
 * came, which days, who came back, how many cards were completed. Pure
 * functions over rows so the page stays a page, and so every figure here is one
 * a reader can trace back to an event.
 */

import { isNearReward } from "@/lib/loyalty";

export const SHOP_TZ = "Africa/Cairo";

export interface EventRow {
  kind: string;
  delta?: number | null;
  staff_label?: string | null;
  created_at: string;
  member_id: string;
}

export interface MemberRow {
  id: string;
  name: string | null;
  phone: string | null;
  stamps: number;
  /** The member's points, on a points shop. */
  points?: number | null;
  created_at: string | null;
  last_visit_at: string | null;
}

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: SHOP_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The shop's own calendar day for an instant, as YYYY-MM-DD. */
export function dayKey(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return "";
  return dayFormatter.format(date);
}

/** Today in the shop's timezone. */
export function todayKey(now: Date = new Date()): string {
  return dayKey(now);
}

/** Every shop day from `from` to `to`, inclusive. Empty when the order is wrong. */
export function dayKeysBetween(from: string, to: string): string[] {
  const start = new Date(`${from}T12:00:00Z`);
  const end = new Date(`${to}T12:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];
  if (start > end) return [];
  const keys: string[] = [];
  for (let t = start.getTime(); t <= end.getTime(); t += 24 * 3600_000) {
    const key = new Date(t).toISOString().slice(0, 10);
    keys.push(key);
    if (keys.length > 1500) break;
  }
  return keys;
}

/** `from` shifted back by `days`, as a day key. */
export function shiftKey(from: string, days: number): string {
  const start = new Date(`${from}T12:00:00Z`);
  if (Number.isNaN(start.getTime())) return from;
  return new Date(start.getTime() + days * 24 * 3600_000).toISOString().slice(0, 10);
}

export interface SeriesPoint {
  key: string;
  label: string;
  visits: number;
  customers: number;
}

export interface RangeCustomer {
  id: string;
  name: string;
  phone: string | null;
  visits: number;
  cameBack: boolean;
}

export interface RecentVisit {
  key: string;
  name: string;
  when: string;
}

export interface Summary {
  from: string;
  to: string;
  days: number;
  granularity: "day" | "week";
  series: SeriesPoint[];
  customers: number;
  visits: number;
  /** The window of the same length immediately before this one. */
  previous: { from: string; to: string; customers: number; visits: number; rewards: number };
  /** Visits today and yesterday, whatever the range is. */
  todayVisits: number;
  yesterdayVisits: number;
  /** The last few things that happened, newest first, with names and amounts. */
  activity: {
    key: string;
    name: string;
    kind: "stamp" | "redeem";
    delta: number;
    when: string;
  }[];
  /** Which card this shop runs, and what its members hold. */
  program: "stamps" | "points";
  programTarget: number;
  egpPerPoint: number;
  totalBalance: number;
  averageBalance: number;
  buckets: { once: number; twice: number; fourPlus: number };
  completedCards: number;
  rewardsTaken: number;
  rewardsMembers: number;
  averageVisits: number;
  newMembers: number;
  totalMembers: number;
  oneAway: number;
  lapsed: number;
  cameBackAfterNudge: number;
  rangeCustomers: RangeCustomer[];
  cameBackCount: number;
  recent: RecentVisit[];
  capped: boolean;
}

/** Sunday-based week key, so a long range can still be drawn as bars. */
function weekKeyOf(key: string): string {
  const date = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return key;
  const day = date.getUTCDay();
  return new Date(date.getTime() - day * 24 * 3600_000).toISOString().slice(0, 10);
}

export function summarise(input: {
  members: MemberRow[] | null;
  events: EventRow[] | null;
  rewardTarget: number;
  /** The shop's card type and points target, when it runs points. */
  program?: "stamps" | "points";
  pointsTarget?: number;
  egpPerPoint?: number;
  /** Today in the shop's timezone, for the scans-today counter. */
  today?: string;
  from: string;
  to: string;
  capped?: boolean;
  /** member id -> when the come-back message last went out, when it is known. */
  nudgedAt?: Record<string, string | null>;
}): Summary {
  const members = input.members || [];
  // Oldest first: the card-completion walk below depends on order.
  const events = (input.events || [])
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  const from = input.from;
  const to = input.to;
  const keys = dayKeysBetween(from, to);
  const inRange = (key: string) => key >= from && key <= to;

  const nameById = new Map(members.map((m) => [m.id, m]));
  // Only genuine positive earn events by staff count as visits; system clamps
  // and adjustments are excluded.
  const stampEvents = events.filter(
    (e) =>
      e.kind === "stamp" &&
      (e.delta === undefined || e.delta === null || Number(e.delta) > 0) &&
      e.staff_label !== "system"
  );

  // Deduplicate visits per (member_id, calendar day) so a customer stamped
  // multiple times in one day counts as one visit, matching the footnote.
  const memberVisitDays = new Map<string, Set<string>>();
  for (const event of stampEvents) {
    const key = dayKey(event.created_at);
    if (!key) continue;
    let daysSet = memberVisitDays.get(event.member_id);
    if (!daysSet) {
      daysSet = new Set<string>();
      memberVisitDays.set(event.member_id, daysSet);
    }
    daysSet.add(key);
  }

  // Per member: distinct visit days inside the range, and the first day they
  // ever came, which is what separates a return visit from a first one.
  let rangeVisits = 0;
  const rangeCustomers: RangeCustomer[] = [];
  for (const [id, daysSet] of memberVisitDays.entries()) {
    let visits = 0;
    let firstKey = "";
    for (const key of daysSet) {
      if (!firstKey || key < firstKey) firstKey = key;
      if (inRange(key)) visits += 1;
    }
    if (visits > 0) {
      rangeVisits += visits;
      const member = nameById.get(id);
      rangeCustomers.push({
        id,
        name: member?.name || "—",
        phone: member?.phone || null,
        visits,
        cameBack: Boolean(firstKey) && firstKey < from,
      });
    }
  }
  rangeCustomers.sort((a, b) => b.visits - a.visits || a.name.localeCompare(b.name));

  let once = 0;
  let twice = 0;
  let fourPlus = 0;
  for (const customer of rangeCustomers) {
    if (customer.visits >= 4) fourPlus += 1;
    else if (customer.visits >= 2) twice += 1;
    else once += 1;
  }

  // Which card the shop runs, and what its members are holding on it. The card
  // type belongs to the shop, so this is one number for the whole page.
  const program: "stamps" | "points" = input.program === "points" ? "points" : "stamps";
  const pointsTarget = Math.max(1, Number(input.pointsTarget ?? 500) || 500);
  const egpPerPoint =
    Number.isFinite(Number(input.egpPerPoint)) && Number(input.egpPerPoint) >= 1
      ? Number(input.egpPerPoint)
      : 10;
  const programTarget =
    program === "points" ? pointsTarget : Math.max(2, input.rewardTarget || 8);
  const balanceOf = (m: MemberRow) =>
    program === "points"
      ? Math.max(0, Number(m.points ?? 0) || 0)
      : Math.max(0, Number(m.stamps ?? 0) || 0);

  // A card is complete the moment a run reaches the shop's target.
  // Redeeming starts a new card; an undo takes back off.
  const target = program === "points" ? programTarget : input.rewardTarget > 0 ? input.rewardTarget : 0;
  const run = new Map<string, number>();
  let completedCards = 0;
  let rewardsTaken = 0;
  const redeemers = new Set<string>();
  for (const event of events) {
    if (event.staff_label === "system") continue;
    const key = dayKey(event.created_at);
    if (event.kind === "stamp") {
      const amount = Math.max(1, Number(event.delta ?? 1) || 1);
      if (event.delta !== undefined && event.delta !== null && Number(event.delta) <= 0) {
        continue;
      }
      const next = (run.get(event.member_id) ?? 0) + (program === "points" ? amount : 1);
      if (target > 0 && next >= target) {
        if (inRange(key)) completedCards += 1;
        run.set(event.member_id, 0);
      } else {
        run.set(event.member_id, next);
      }
    } else if (event.kind === "undo") {
      run.set(event.member_id, Math.max(0, (run.get(event.member_id) ?? 0) - 1));
    } else if (event.kind === "redeem") {
      if (inRange(key)) {
        rewardsTaken += 1;
        redeemers.add(event.member_id);
      }
      run.set(event.member_id, 0);
    }
  }

  const newMembers = members.filter((m) => {
    if (!m.created_at) return false;
    return inRange(dayKey(m.created_at));
  }).length;

  // A range long enough to be unreadable as days becomes weeks. Each
  // (member_id, day) counts once, and distinct customers are tracked per bucket.
  const granularity: "day" | "week" = keys.length > 31 ? "week" : "day";
  const seriesMap = new Map<string, { visits: number; customers: Set<string> }>();
  for (const key of keys) {
    const bucketKey = granularity === "day" ? key : weekKeyOf(key);
    if (!seriesMap.has(bucketKey)) {
      seriesMap.set(bucketKey, { visits: 0, customers: new Set<string>() });
    }
  }
  for (const [memberId, daysSet] of memberVisitDays.entries()) {
    for (const key of daysSet) {
      if (!inRange(key)) continue;
      const bucketKey = granularity === "day" ? key : weekKeyOf(key);
      const bucket = seriesMap.get(bucketKey);
      if (!bucket) continue;
      bucket.visits += 1;
      bucket.customers.add(memberId);
    }
  }
  const series: SeriesPoint[] = [...seriesMap.entries()].map(([key, bucket]) => ({
    key,
    label: key,
    visits: bucket.visits,
    customers: bucket.customers.size,
  }));

  const recent: RecentVisit[] = stampEvents
    .filter((event) => inRange(dayKey(event.created_at)))
    .slice(-12)
    .reverse()
    .map((event, index) => ({
      key: `${event.member_id}-${event.created_at}-${index}`,
      name: nameById.get(event.member_id)?.name || "—",
      when: event.created_at,
    }));

  // The three counters the Numbers page used to own, carried over so folding
  // that page in loses nothing.
  const nowMs = Date.now();
  const twentyOneDays = 21 * 24 * 3600_000;
  const oneAway = members.filter((m) =>
    isNearReward(balanceOf(m), programTarget, program)
  ).length;
  const lapsed = members.filter((m) => {
    const reference = m.last_visit_at || m.created_at;
    if (!reference) return false;
    const at = new Date(reference).getTime();
    return Number.isFinite(at) && nowMs - at > twentyOneDays;
  }).length;
  const nudgedAt = input.nudgedAt || {};
  const cameBackAfterNudge = members.filter((m) => {
    const nudged = nudgedAt[m.id];
    if (!nudged || !m.last_visit_at) return false;
    return new Date(m.last_visit_at).getTime() > new Date(nudged).getTime();
  }).length;

  const totalBalance = members.reduce((sum, m) => sum + balanceOf(m), 0);
  const averageBalance =
    members.length > 0 ? Math.round(totalBalance / members.length) : 0;

  // The window of the same length just before this one, so the page can say
  // whether the period is up or down instead of showing a number in a vacuum.
  const spanDays = keys.length;
  const prevTo = shiftKey(from, -1);
  const prevFrom = shiftKey(prevTo, -(spanDays - 1));
  const prevCustomers = new Set<string>();
  let prevVisits = 0;
  let prevRewards = 0;
  for (const [memberId, daysSet] of memberVisitDays.entries()) {
    for (const key of daysSet) {
      if (key >= prevFrom && key <= prevTo) {
        prevVisits += 1;
        prevCustomers.add(memberId);
      }
    }
  }
  for (const event of events) {
    if (event.kind !== "redeem" || event.staff_label === "system") continue;
    const key = dayKey(event.created_at);
    if (key >= prevFrom && key <= prevTo) prevRewards += 1;
  }

  // Today and yesterday, deduplicated by member day so each customer counts once.
  const todayKeyValue = input.today || todayKey();
  const yesterdayKeyValue = shiftKey(todayKeyValue, -1);
  let todayVisits = 0;
  let yesterdayVisits = 0;
  for (const daysSet of memberVisitDays.values()) {
    if (daysSet.has(todayKeyValue)) todayVisits += 1;
    if (daysSet.has(yesterdayKeyValue)) yesterdayVisits += 1;
  }

  return {
    from,
    to,
    days: keys.length,
    granularity,
    series,
    customers: rangeCustomers.length,
    visits: rangeVisits,
    previous: {
      from: prevFrom,
      to: prevTo,
      customers: prevCustomers.size,
      visits: prevVisits,
      rewards: prevRewards,
    },
    todayVisits,
    yesterdayVisits,
    // The feed is part of the page, so it obeys the period like the tiles do:
    // a shop looking at today must not see yesterday's visits in the list.
    activity: events
      .filter(
        (event) =>
          event.staff_label !== "system" &&
          ((event.kind === "stamp" &&
            (event.delta === undefined ||
              event.delta === null ||
              Number(event.delta) > 0)) ||
            event.kind === "redeem") &&
          inRange(dayKey(event.created_at))
      )
      .slice(-14)
      .reverse()
      .map((event, index) => ({
        key: `${event.member_id}-${event.created_at}-${index}`,
        name: nameById.get(event.member_id)?.name || "—",
        kind: event.kind === "redeem" ? ("redeem" as const) : ("stamp" as const),
        delta: Number(event.delta ?? 0) || 0,
        when: event.created_at,
      })),
    program,
    programTarget,
    egpPerPoint,
    totalBalance,
    averageBalance,
    buckets: { once, twice, fourPlus },
    completedCards,
    rewardsTaken,
    rewardsMembers: redeemers.size,
    averageVisits: rangeCustomers.length > 0 ? rangeVisits / rangeCustomers.length : 0,
    newMembers,
    totalMembers: members.length,
    oneAway,
    lapsed,
    cameBackAfterNudge,
    rangeCustomers,
    cameBackCount: rangeCustomers.filter((c) => c.cameBack).length,
    recent,
    capped: Boolean(input.capped),
  };
}
