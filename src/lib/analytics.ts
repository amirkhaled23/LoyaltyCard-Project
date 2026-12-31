/**
 * The shop's own history, read as numbers over a range the owner picks: who
 * came, which days, who came back, how many cards were completed. Pure
 * functions over rows so the page stays a page, and so every figure here is one
 * a reader can trace back to an event.
 */

import { isNearReward, resolveProgram } from "@/lib/loyalty";
import { splitStaffBranch } from "@/lib/shop-extras";

export const SHOP_TZ = "Africa/Cairo";

export type CardFilter = "all" | "stamps" | "points";
export type AnalyticsMetric = "visits" | "newMembers" | "earned" | "rewards";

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
  /** The member's card program when the shop supports both. */
  program?: string | null;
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

/** Egypt week order: Saturday (6) through Friday (5). */
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;

export interface SeriesPoint {
  key: string;
  label: string;
  visits: number;
  customers: number;
  newMembers: number;
  earned: number;
  rewards: number;
}

export interface RangeCustomer {
  id: string;
  name: string;
  phone: string | null;
  visits: number;
  cameBack: boolean;
  balance: number;
  target: number;
  program: "stamps" | "points";
}

export interface RecentVisit {
  key: string;
  name: string;
  when: string;
}

export interface ActivityItem {
  key: string;
  memberId: string;
  name: string;
  kind: "stamp" | "redeem";
  program: "stamps" | "points";
  delta: number;
  when: string;
}

export interface StaffBreakdownRow {
  label: string;
  stamps: number;
  redeems: number;
  total: number;
}

export interface FraudAlert {
  kind: "rapid_stamps" | "rapid_redeems";
  memberId: string;
  memberName: string;
  count: number;
  windowLabel: string;
  lastAt: string;
  staffLabel?: string;
}

export interface Summary {
  from: string;
  to: string;
  days: number;
  granularity: "day" | "week";
  series: SeriesPoint[];
  customers: number;
  visits: number;
  issued: number;
  repeatRate: number;
  returningVisits: number;
  firstTimeVisits: number;
  progressBuckets: {
    starting: number;
    building: number;
    almost: number;
    ready: number;
  };
  weekdayVisits: { day: number; visits: number }[];
  cardCounts: { all: number; stamps: number; points: number };
  activeCardFilter: CardFilter;
  /** The window of the same length immediately before this one. */
  previous: {
    from: string;
    to: string;
    customers: number;
    visits: number;
    rewards: number;
    newMembers: number;
    issued: number;
  };
  /** Visits today and yesterday, whatever the range is. */
  todayVisits: number;
  yesterdayVisits: number;
  /** The last few things that happened, newest first, with names and amounts. */
  activity: ActivityItem[];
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
  staffBreakdown: StaffBreakdownRow[];
  branchBreakdown: StaffBreakdownRow[];
  fraudAlerts: FraudAlert[];
  capped: boolean;
}

/** Sunday-based week key, so a long range can still be drawn as bars. */
function weekKeyOf(key: string): string {
  const date = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return key;
  const day = date.getUTCDay();
  return new Date(date.getTime() - day * 24 * 3600_000).toISOString().slice(0, 10);
}

function dayOfWeek(key: string): number {
  const date = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return 0;
  return date.getUTCDay();
}

export function summarise(input: {
  members: MemberRow[] | null;
  events: EventRow[] | null;
  rewardTarget: number;
  /** Raw shop loyalty mode (`stamps` | `points` | `both`) for per-member program resolution. */
  shopMode?: string | null;
  /** Active card filter pill. */
  cardFilter?: CardFilter;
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
  const allMembers = input.members || [];
  const shopMode = input.shopMode ?? input.program ?? "stamps";
  const activeCardFilter: CardFilter =
    input.cardFilter === "stamps" || input.cardFilter === "points"
      ? input.cardFilter
      : "all";

  const programByMemberId = new Map<string, "stamps" | "points">();
  let stampMemberCount = 0;
  let pointsMemberCount = 0;
  for (const m of allMembers) {
    const resolved = resolveProgram(shopMode, m.program);
    programByMemberId.set(m.id, resolved);
    if (resolved === "points") pointsMemberCount += 1;
    else stampMemberCount += 1;
  }

  const cardCounts = {
    all: allMembers.length,
    stamps: stampMemberCount,
    points: pointsMemberCount,
  };

  const members =
    activeCardFilter === "all"
      ? allMembers
      : allMembers.filter((m) => programByMemberId.get(m.id) === activeCardFilter);
  const allowedMemberIds = new Set(members.map((m) => m.id));

  // Oldest first: the card-completion walk below depends on order.
  const events = (input.events || [])
    .filter((e) => activeCardFilter === "all" || allowedMemberIds.has(e.member_id))
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  const from = input.from;
  const to = input.to;
  const keys = dayKeysBetween(from, to);
  const inRange = (key: string) => key >= from && key <= to;

  const pointsTarget = Math.max(1, Number(input.pointsTarget ?? 500) || 500);
  const stampsTarget = Math.max(2, input.rewardTarget || 8);
  const egpPerPoint =
    Number.isFinite(Number(input.egpPerPoint)) && Number(input.egpPerPoint) >= 1
      ? Number(input.egpPerPoint)
      : 10;

  const program: "stamps" | "points" =
    activeCardFilter === "points"
      ? "points"
      : activeCardFilter === "stamps"
      ? "stamps"
      : input.program === "points"
      ? "points"
      : "stamps";
  const programTarget = program === "points" ? pointsTarget : stampsTarget;

  const memberProgramOf = (memberId: string): "stamps" | "points" =>
    programByMemberId.get(memberId) ?? program;
  const targetForProgram = (prog: "stamps" | "points") =>
    prog === "points" ? pointsTarget : stampsTarget;
  const balanceForMember = (m: MemberRow, prog?: "stamps" | "points") => {
    const resolved = prog ?? memberProgramOf(m.id);
    return resolved === "points"
      ? Math.max(0, Number(m.points ?? 0) || 0)
      : Math.max(0, Number(m.stamps ?? 0) || 0);
  };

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
  // multiple times in one day counts as one visit.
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
  // ever came, which separates returning visits from first visits.
  let rangeVisits = 0;
  let returningVisits = 0;
  let firstTimeVisits = 0;
  let repeatCustomers = 0;
  const weekdayMap = new Map<number, number>();
  for (const d of WEEK_ORDER) weekdayMap.set(d, 0);

  const rangeCustomers: RangeCustomer[] = [];
  for (const [id, daysSet] of memberVisitDays.entries()) {
    let visits = 0;
    let firstKey = "";
    for (const key of daysSet) {
      if (!firstKey || key < firstKey) firstKey = key;
    }
    const sortedRangeDays = [...daysSet].filter(inRange).sort();
    visits = sortedRangeDays.length;
    if (visits > 0) {
      rangeVisits += visits;
      const visitedBeforeRange = Boolean(firstKey) && firstKey < from;
      if (visitedBeforeRange || visits >= 2) repeatCustomers += 1;

      for (let i = 0; i < sortedRangeDays.length; i += 1) {
        const day = sortedRangeDays[i];
        const wd = dayOfWeek(day);
        weekdayMap.set(wd, (weekdayMap.get(wd) ?? 0) + 1);
        if (visitedBeforeRange || i > 0) returningVisits += 1;
        else firstTimeVisits += 1;
      }

      const member = nameById.get(id);
      const memberProg = memberProgramOf(id);
      rangeCustomers.push({
        id,
        name: member?.name || "—",
        phone: member?.phone || null,
        visits,
        cameBack: visitedBeforeRange || visits >= 2,
        balance: member ? balanceForMember(member, memberProg) : 0,
        target: targetForProgram(memberProg),
        program: memberProg,
      });
    }
  }
  rangeCustomers.sort((a, b) => b.visits - a.visits || a.name.localeCompare(b.name));

  const repeatRate =
    rangeCustomers.length > 0
      ? Math.round((repeatCustomers / rangeCustomers.length) * 100)
      : 0;

  let once = 0;
  let twice = 0;
  let fourPlus = 0;
  for (const customer of rangeCustomers) {
    if (customer.visits >= 4) fourPlus += 1;
    else if (customer.visits >= 2) twice += 1;
    else once += 1;
  }

  // Loyalty journey progress distribution across all filtered members.
  const progressBuckets = { starting: 0, building: 0, almost: 0, ready: 0 };
  for (const m of members) {
    const memberProg = memberProgramOf(m.id);
    const bal = balanceForMember(m, memberProg);
    const tgt = targetForProgram(memberProg);
    const ratio = tgt > 0 ? bal / tgt : 0;
    if (ratio >= 1) progressBuckets.ready += 1;
    else if (ratio >= 0.75) progressBuckets.almost += 1;
    else if (ratio >= 0.25) progressBuckets.building += 1;
    else progressBuckets.starting += 1;
  }

  // A card is complete the moment a run reaches the shop's target.
  const run = new Map<string, number>();
  let completedCards = 0;
  let rewardsTaken = 0;
  let issued = 0;
  const redeemers = new Set<string>();
  for (const event of events) {
    if (event.staff_label === "system") continue;
    const key = dayKey(event.created_at);
    const memberProg = memberProgramOf(event.member_id);
    const memberTarget = targetForProgram(memberProg);
    if (event.kind === "stamp") {
      if (event.delta !== undefined && event.delta !== null && Number(event.delta) <= 0) {
        continue;
      }
      const amount = Math.max(1, Number(event.delta ?? 1) || 1);
      if (inRange(key)) {
        issued += memberProg === "points" ? amount : amount;
      }
      const next = (run.get(event.member_id) ?? 0) + (memberProg === "points" ? amount : amount);
      if (memberTarget > 0 && next >= memberTarget) {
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

  // Build daily or weekly time-series buckets for all 4 metrics.
  const granularity: "day" | "week" = keys.length > 31 ? "week" : "day";
  const seriesMap = new Map<
    string,
    {
      visits: number;
      customers: Set<string>;
      newMembers: number;
      earned: number;
      rewards: number;
    }
  >();
  for (const key of keys) {
    const bucketKey = granularity === "day" ? key : weekKeyOf(key);
    if (!seriesMap.has(bucketKey)) {
      seriesMap.set(bucketKey, {
        visits: 0,
        customers: new Set<string>(),
        newMembers: 0,
        earned: 0,
        rewards: 0,
      });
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
  for (const m of members) {
    if (!m.created_at) continue;
    const key = dayKey(m.created_at);
    if (!inRange(key)) continue;
    const bucket = seriesMap.get(granularity === "day" ? key : weekKeyOf(key));
    if (bucket) bucket.newMembers += 1;
  }
  for (const event of events) {
    if (event.staff_label === "system") continue;
    const key = dayKey(event.created_at);
    if (!inRange(key)) continue;
    const bucket = seriesMap.get(granularity === "day" ? key : weekKeyOf(key));
    if (!bucket) continue;
    if (
      event.kind === "stamp" &&
      (event.delta === undefined || event.delta === null || Number(event.delta) > 0)
    ) {
      bucket.earned += Math.max(1, Number(event.delta ?? 1) || 1);
    } else if (event.kind === "redeem") {
      bucket.rewards += 1;
    }
  }

  const series: SeriesPoint[] = [...seriesMap.entries()].map(([key, bucket]) => ({
    key,
    label: key,
    visits: bucket.visits,
    customers: bucket.customers.size,
    newMembers: bucket.newMembers,
    earned: bucket.earned,
    rewards: bucket.rewards,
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

  const nowMs = Date.now();
  const twentyOneDays = 21 * 24 * 3600_000;
  const oneAway = members.filter((m) => {
    const memberProg = memberProgramOf(m.id);
    return isNearReward(
      balanceForMember(m, memberProg),
      targetForProgram(memberProg),
      memberProg
    );
  }).length;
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

  const totalBalance = members.reduce(
    (sum, m) => sum + balanceForMember(m, memberProgramOf(m.id)),
    0
  );
  const averageBalance =
    members.length > 0 ? Math.round(totalBalance / members.length) : 0;

  // Previous window of equal length for delta comparisons.
  const spanDays = keys.length;
  const prevTo = shiftKey(from, -1);
  const prevFrom = shiftKey(prevTo, -(spanDays - 1));
  const prevCustomers = new Set<string>();
  let prevVisits = 0;
  let prevRewards = 0;
  let prevIssued = 0;
  for (const [memberId, daysSet] of memberVisitDays.entries()) {
    for (const key of daysSet) {
      if (key >= prevFrom && key <= prevTo) {
        prevVisits += 1;
        prevCustomers.add(memberId);
      }
    }
  }
  for (const event of events) {
    if (event.staff_label === "system") continue;
    const key = dayKey(event.created_at);
    if (key < prevFrom || key > prevTo) continue;
    if (event.kind === "redeem") prevRewards += 1;
    else if (
      event.kind === "stamp" &&
      (event.delta === undefined || event.delta === null || Number(event.delta) > 0)
    ) {
      prevIssued += Math.max(1, Number(event.delta ?? 1) || 1);
    }
  }
  const prevNewMembers = members.filter((m) => {
    if (!m.created_at) return false;
    const key = dayKey(m.created_at);
    return key >= prevFrom && key <= prevTo;
  }).length;

  // Today and yesterday, deduplicated by member day.
  const todayKeyValue = input.today || todayKey();
  const yesterdayKeyValue = shiftKey(todayKeyValue, -1);
  let todayVisits = 0;
  let yesterdayVisits = 0;
  for (const daysSet of memberVisitDays.values()) {
    if (daysSet.has(todayKeyValue)) todayVisits += 1;
    if (daysSet.has(yesterdayKeyValue)) yesterdayVisits += 1;
  }

  // Per-staff and per-branch activity breakdown & anti-fraud spike detection inside [from, to].
  const staffMap = new Map<string, { stamps: number; redeems: number }>();
  const branchMap = new Map<string, { stamps: number; redeems: number }>();
  const stampsByMember = new Map<string, Array<{ ts: number; staff: string }>>();
  const redeemsByMember = new Map<string, Array<{ ts: number; staff: string }>>();
  for (const event of events) {
    if (event.staff_label === "system") continue;
    if (!inRange(dayKey(event.created_at))) continue;
    const isPositiveStamp =
      event.kind === "stamp" &&
      (event.delta === undefined || event.delta === null || Number(event.delta) > 0);
    const isRedeem = event.kind === "redeem";
    if (!isPositiveStamp && !isRedeem) continue;

    const rawLabel = (event.staff_label || "staff").trim() || "staff";
    const { staff: staffName, branch: branchName } = splitStaffBranch(rawLabel);

    const row = staffMap.get(staffName) || { stamps: 0, redeems: 0 };
    if (isPositiveStamp) row.stamps += 1;
    if (isRedeem) row.redeems += 1;
    staffMap.set(staffName, row);

    if (branchName) {
      const bRow = branchMap.get(branchName) || { stamps: 0, redeems: 0 };
      if (isPositiveStamp) bRow.stamps += 1;
      if (isRedeem) bRow.redeems += 1;
      branchMap.set(branchName, bRow);
    }

    const ts = new Date(event.created_at).getTime();
    if (!Number.isFinite(ts)) continue;
    if (isPositiveStamp && staffName !== "referral" && staffName !== "birthday") {
      const list = stampsByMember.get(event.member_id) || [];
      list.push({ ts, staff: rawLabel });
      stampsByMember.set(event.member_id, list);
    }
    if (isRedeem) {
      const list = redeemsByMember.get(event.member_id) || [];
      list.push({ ts, staff: rawLabel });
      redeemsByMember.set(event.member_id, list);
    }
  }

  const staffBreakdown: StaffBreakdownRow[] = Array.from(staffMap.entries())
    .map(([label, counts]) => ({
      label,
      stamps: counts.stamps,
      redeems: counts.redeems,
      total: counts.stamps + counts.redeems,
    }))
    .sort((a, b) => b.total - a.total);

  const branchBreakdown: StaffBreakdownRow[] = Array.from(branchMap.entries())
    .map(([label, counts]) => ({
      label,
      stamps: counts.stamps,
      redeems: counts.redeems,
      total: counts.stamps + counts.redeems,
    }))
    .sort((a, b) => b.total - a.total);

  const fraudAlerts: FraudAlert[] = [];
  const HOUR_MS = 60 * 60 * 1000;
  const DAY_WINDOW_MS = 24 * HOUR_MS;
  for (const [memberId, entries] of stampsByMember.entries()) {
    if (entries.length < 3) continue;
    entries.sort((a, b) => a.ts - b.ts);
    let maxInWindow = 0;
    let peakEnd = entries[0].ts;
    let peakStaff = entries[0].staff;
    let left = 0;
    for (let right = 0; right < entries.length; right += 1) {
      while (entries[right].ts - entries[left].ts > HOUR_MS) left += 1;
      const winCount = right - left + 1;
      if (winCount >= maxInWindow) {
        maxInWindow = winCount;
        peakEnd = entries[right].ts;
        peakStaff = entries[right].staff;
      }
    }
    if (maxInWindow >= 3) {
      fraudAlerts.push({
        kind: "rapid_stamps",
        memberId,
        memberName: nameById.get(memberId)?.name || "—",
        count: maxInWindow,
        windowLabel: "60m",
        lastAt: new Date(peakEnd).toISOString(),
        staffLabel: peakStaff,
      });
    }
  }
  for (const [memberId, entries] of redeemsByMember.entries()) {
    if (entries.length < 2) continue;
    entries.sort((a, b) => a.ts - b.ts);
    let maxInWindow = 0;
    let peakEnd = entries[0].ts;
    let peakStaff = entries[0].staff;
    let left = 0;
    for (let right = 0; right < entries.length; right += 1) {
      while (entries[right].ts - entries[left].ts > DAY_WINDOW_MS) left += 1;
      const winCount = right - left + 1;
      if (winCount >= maxInWindow) {
        maxInWindow = winCount;
        peakEnd = entries[right].ts;
        peakStaff = entries[right].staff;
      }
    }
    if (maxInWindow >= 2) {
      fraudAlerts.push({
        kind: "rapid_redeems",
        memberId,
        memberName: nameById.get(memberId)?.name || "—",
        count: maxInWindow,
        windowLabel: "24h",
        lastAt: new Date(peakEnd).toISOString(),
        staffLabel: peakStaff,
      });
    }
  }
  fraudAlerts.sort(
    (a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime()
  );

  return {
    from,
    to,
    days: keys.length,
    granularity,
    series,
    customers: rangeCustomers.length,
    visits: rangeVisits,
    issued,
    repeatRate,
    returningVisits,
    firstTimeVisits,
    progressBuckets,
    weekdayVisits: WEEK_ORDER.map((day) => ({
      day,
      visits: weekdayMap.get(day) ?? 0,
    })),
    cardCounts,
    activeCardFilter,
    previous: {
      from: prevFrom,
      to: prevTo,
      customers: prevCustomers.size,
      visits: prevVisits,
      rewards: prevRewards,
      newMembers: prevNewMembers,
      issued: prevIssued,
    },
    todayVisits,
    yesterdayVisits,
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
        memberId: event.member_id,
        name: nameById.get(event.member_id)?.name || "—",
        kind: event.kind === "redeem" ? ("redeem" as const) : ("stamp" as const),
        program: memberProgramOf(event.member_id),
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
    staffBreakdown,
    branchBreakdown,
    fraudAlerts: fraudAlerts.slice(0, 12),
    capped: Boolean(input.capped),
  };
}
