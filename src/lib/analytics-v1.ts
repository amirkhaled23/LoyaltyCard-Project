/**
 * Analytics v1 data layer.
 * Uses the `get_shop_analytics_v1` Postgres RPC for SQL-aggregated counts,
 * all-time first-visit lookup (accurate Returning Share), 4-band Cairo hourly
 * traffic, and staff PIN breakdown. Falls back cleanly to targeted range
 * queries if the SQL migration has not been applied yet.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { dayKey, dayKeysBetween, shiftKey, SHOP_TZ, type CardFilter } from "@/lib/analytics";
import { isNearReward, parseEgpPerPoint, parsePointsTarget, resolveProgram } from "@/lib/loyalty";
import { splitStaffBranch } from "@/lib/shop-extras";

export type HourBandKey = "before12" | "12to4" | "4to8" | "after8";

export interface AnalyticsV1DailyPoint {
  key: string;
  visitDays: number;
}

export interface AnalyticsV1WeekdayPoint {
  day: number;
  visitDays: number;
}

export interface AnalyticsV1HourPoint {
  band: HourBandKey;
  count: number;
}

export interface AnalyticsV1StaffRow {
  label: string;
  earns: number;
  redeems: number;
  total: number;
}

export interface AnalyticsV1FraudFlag {
  memberId: string;
  memberName: string;
  kind: "rapid_stamps" | "rapid_redeems" | "both";
  stampCount: number;
  redeemCount: number;
  staffLabel: string;
  lastAt: string;
}

export interface AnalyticsV1RecentItem {
  key: string;
  memberId: string;
  name: string;
  kind: "stamp" | "redeem";
  program: "stamps" | "points";
  delta: number;
  staffLabel: string;
  when: string;
}

export interface AnalyticsV1ActionRow {
  count: number;
  reachable: number;
}

export interface AnalyticsV1Summary {
  source: "rpc" | "fallback";
  from: string;
  to: string;
  prevFrom: string;
  prevTo: string;
  days: number;
  program: "stamps" | "points";
  programTarget: number;
  egpPerPoint: number;
  activeCardFilter: CardFilter;
  cardCounts: { all: number; stamps: number; points: number };

  // 1. Core Health — Row 1
  totalMembers: number;
  prevTotalMembers: number;
  activeMembers: number;
  prevActiveMembers: number;
  newJoined: number;
  newStamped: number;
  prevNewJoined: number;
  dormant: number;
  prevDormant: number;

  // 2. Core Health — Row 2 (Repeat visits)
  visitDays: number;
  prevVisitDays: number;
  repeatRate: number;
  prevRepeatRate: number;
  visitsPerMember: number;
  prevVisitsPerMember: number;
  returningShare: number;
  prevReturningShare: number;
  lastVisitDate: string | null;

  // 3. Needs action now
  actions: {
    oneStepAway: AnalyticsV1ActionRow;
    rewardWaiting: AnalyticsV1ActionRow;
    dormant21: AnalyticsV1ActionRow;
  };

  // 4. Traffic (one card, three tabs)
  daily: AnalyticsV1DailyPoint[];
  weekdays: AnalyticsV1WeekdayPoint[];
  hours: AnalyticsV1HourPoint[];

  // 5. Rewards & points
  rewardsEarned: number;
  prevRewardsEarned: number;
  rewardsRedeemed: number;
  prevRewardsRedeemed: number;
  rewardsWaiting: number;
  pointsIssued: number;
  prevPointsIssued: number;
  pointsRedeemed: number;
  outstandingPoints: number;

  // 6. Team & activity
  staff: AnalyticsV1StaffRow[];
  fraudFlags: AnalyticsV1FraudFlag[];
  recent: AnalyticsV1RecentItem[];
}

const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;

const hourFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: SHOP_TZ,
  hour: "numeric",
  hour12: false,
});

function cairoHourOf(iso: string): number {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 12;
  const h = Number(hourFormatter.format(d));
  return Number.isFinite(h) ? h % 24 : 12;
}

function bandForHour(h: number): HourBandKey {
  if (h < 12) return "before12";
  if (h < 16) return "12to4";
  if (h < 20) return "4to8";
  return "after8";
}

function dayOfWeekUtc(key: string): number {
  const d = new Date(`${key}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? 0 : d.getUTCDay();
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

interface MemberLite {
  id: string;
  name: string | null;
  program?: string | null;
  stamps: number;
  points: number | null;
  created_at: string | null;
  last_visit_at: string | null;
}

interface EventLite {
  kind: string;
  delta: number | null;
  staff_label: string | null;
  created_at: string;
  member_id: string;
}

function buildDeduplicatedFraudFlags(
  events: EventLite[],
  nameById: Map<string, string>,
  from: string,
  to: string
): AnalyticsV1FraudFlag[] {
  const HOUR_MS = 60 * 60 * 1000;
  const DAY_MS = 24 * HOUR_MS;
  const stampsByMember = new Map<string, Array<{ ts: number; iso: string; staff: string }>>();
  const redeemsByMember = new Map<string, Array<{ ts: number; iso: string; staff: string }>>();

  for (const ev of events) {
    if (ev.staff_label === "system") continue;
    const dk = dayKey(ev.created_at);
    if (dk < from || dk > to) continue;
    const ts = new Date(ev.created_at).getTime();
    if (!Number.isFinite(ts)) continue;
    const staff = (ev.staff_label || "staff").trim() || "staff";
    if (
      ev.kind === "stamp" &&
      (ev.delta === null || ev.delta === undefined || Number(ev.delta) > 0) &&
      staff !== "referral" &&
      staff !== "birthday"
    ) {
      const list = stampsByMember.get(ev.member_id) || [];
      list.push({ ts, iso: ev.created_at, staff });
      stampsByMember.set(ev.member_id, list);
    } else if (ev.kind === "redeem") {
      const list = redeemsByMember.get(ev.member_id) || [];
      list.push({ ts, iso: ev.created_at, staff });
      redeemsByMember.set(ev.member_id, list);
    }
  }

  const merged = new Map<string, AnalyticsV1FraudFlag>();

  for (const [memberId, entries] of stampsByMember.entries()) {
    if (entries.length < 3) continue;
    entries.sort((a, b) => a.ts - b.ts);
    let maxInWin = 0;
    let peakIso = entries[0].iso;
    let peakStaff = entries[0].staff;
    let left = 0;
    for (let right = 0; right < entries.length; right += 1) {
      while (entries[right].ts - entries[left].ts > HOUR_MS) left += 1;
      const cnt = right - left + 1;
      if (cnt >= maxInWin) {
        maxInWin = cnt;
        peakIso = entries[right].iso;
        peakStaff = entries[right].staff;
      }
    }
    if (maxInWin >= 3) {
      merged.set(memberId, {
        memberId,
        memberName: nameById.get(memberId) || "—",
        kind: "rapid_stamps",
        stampCount: maxInWin,
        redeemCount: 0,
        staffLabel: peakStaff,
        lastAt: peakIso,
      });
    }
  }

  for (const [memberId, entries] of redeemsByMember.entries()) {
    if (entries.length < 2) continue;
    entries.sort((a, b) => a.ts - b.ts);
    let maxInWin = 0;
    let peakIso = entries[0].iso;
    let peakStaff = entries[0].staff;
    let left = 0;
    for (let right = 0; right < entries.length; right += 1) {
      while (entries[right].ts - entries[left].ts > DAY_MS) left += 1;
      const cnt = right - left + 1;
      if (cnt >= maxInWin) {
        maxInWin = cnt;
        peakIso = entries[right].iso;
        peakStaff = entries[right].staff;
      }
    }
    if (maxInWin >= 2) {
      const existing = merged.get(memberId);
      if (existing) {
        existing.kind = "both";
        existing.redeemCount = maxInWin;
        if (new Date(peakIso).getTime() > new Date(existing.lastAt).getTime()) {
          existing.lastAt = peakIso;
          existing.staffLabel = peakStaff;
        }
      } else {
        merged.set(memberId, {
          memberId,
          memberName: nameById.get(memberId) || "—",
          kind: "rapid_redeems",
          stampCount: 0,
          redeemCount: maxInWin,
          staffLabel: peakStaff,
          lastAt: peakIso,
        });
      }
    }
  }

  return Array.from(merged.values())
    .sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime())
    .slice(0, 12);
}

export async function loadShopAnalyticsV1(params: {
  supabase: SupabaseClient;
  shop: {
    id: string;
    loyalty_mode?: string | null;
    reward_target?: number | null;
    points_target?: number | null;
    egp_per_point?: number | null;
  };
  from: string;
  to: string;
  cardFilter: CardFilter;
  deliverableMemberIds: Set<string>;
}): Promise<AnalyticsV1Summary> {
  const { supabase, shop, from, to, cardFilter, deliverableMemberIds } = params;
  const keys = dayKeysBetween(from, to);
  const spanDays = Math.max(1, keys.length);
  const prevTo = shiftKey(from, -1);
  const prevFrom = shiftKey(prevTo, -(spanDays - 1));

  const shopMode = shop.loyalty_mode || "stamps";
  const stampsTarget = Math.max(2, Number(shop.reward_target) || 8);
  const pointsTarget = parsePointsTarget(shop.points_target);
  const egpPerPoint = parseEgpPerPoint(shop.egp_per_point);

  // Load lightweight member metadata (no raw event dump) for Needs Action & card filter counts
  const { data: memberRows } = await supabase
    .from("members")
    .select("id, name, program, stamps, points, created_at, last_visit_at")
    .eq("shop_id", shop.id);

  const allMembers = (memberRows as MemberLite[] | null) || [];
  const programByMember = new Map<string, "stamps" | "points">();
  const nameById = new Map<string, string>();
  let stampCount = 0;
  let pointsCount = 0;

  for (const m of allMembers) {
    const resolved = resolveProgram(shopMode, m.program);
    programByMember.set(m.id, resolved);
    nameById.set(m.id, m.name || "—");
    if (resolved === "points") pointsCount += 1;
    else stampCount += 1;
  }

  const cardCounts = { all: allMembers.length, stamps: stampCount, points: pointsCount };
  const filteredMembers =
    cardFilter === "all"
      ? allMembers
      : allMembers.filter((m) => programByMember.get(m.id) === cardFilter);

  const program: "stamps" | "points" =
    cardFilter === "points"
      ? "points"
      : cardFilter === "stamps"
      ? "stamps"
      : shopMode.toLowerCase() === "points"
      ? "points"
      : "stamps";
  const programTarget = program === "points" ? pointsTarget : stampsTarget;

  // Needs action now counts + reachable via getDeliverablePassMemberIds
  let oneStepCount = 0;
  let oneStepReachable = 0;
  let waitingCount = 0;
  let waitingReachable = 0;
  let dormantCount = 0;
  let dormantReachable = 0;
  let outstandingPointsFallback = 0;

  const dormantCutoff = shiftKey(to, -21);
  for (const m of filteredMembers) {
    const prog = programByMember.get(m.id) ?? program;
    const tgt = prog === "points" ? pointsTarget : stampsTarget;
    const bal =
      prog === "points"
        ? Math.max(0, Number(m.points ?? 0) || 0)
        : Math.max(0, Number(m.stamps ?? 0) || 0);
    if (prog === "points") outstandingPointsFallback += bal;
    const hasPass = deliverableMemberIds.has(m.id);

    if (bal >= tgt) {
      waitingCount += 1;
      if (hasPass) waitingReachable += 1;
    } else if (isNearReward(bal, tgt, prog)) {
      oneStepCount += 1;
      if (hasPass) oneStepReachable += 1;
    }

    if (m.last_visit_at) {
      const lastDay = dayKey(m.last_visit_at);
      if (lastDay && lastDay <= dormantCutoff) {
        dormantCount += 1;
        if (hasPass) dormantReachable += 1;
      }
    }
  }

  // Query range events ONLY for [prevFrom, to] (never 20k all-time rows) for fraud flags + fallback
  const prevFromStartIso = new Date(`${shiftKey(prevFrom, -1)}T00:00:00Z`).toISOString();
  const toEndIso = new Date(`${shiftKey(to, 1)}T23:59:59Z`).toISOString();
  const { data: rangeEventRows } = await supabase
    .from("stamp_events")
    .select("kind, delta, staff_label, created_at, member_id")
    .eq("shop_id", shop.id)
    .gte("created_at", prevFromStartIso)
    .lte("created_at", toEndIso)
    .order("created_at", { ascending: false });

  const allowedIds = new Set(filteredMembers.map((m) => m.id));
  const rangeEvents = ((rangeEventRows as EventLite[] | null) || []).filter(
    (e) => cardFilter === "all" || allowedIds.has(e.member_id)
  );
  const fraudFlags = buildDeduplicatedFraudFlags(rangeEvents, nameById, from, to);

  // Attempt SQL RPC `get_shop_analytics_v1`
  const { data: rpcData, error: rpcErr } = await supabase.rpc("get_shop_analytics_v1", {
    p_shop_id: shop.id,
    p_from: from,
    p_to: to,
    p_card_filter: cardFilter,
  });

  if (!rpcErr && rpcData && typeof rpcData === "object") {
    const r = rpcData as Record<string, unknown>;
    const activeMembers = Number(r.activeMembers ?? 0);
    const prevActiveMembers = Number(r.prevActiveMembers ?? 0);
    const visitDays = Number(r.visitDays ?? 0);
    const prevVisitDays = Number(r.prevVisitDays ?? 0);
    const repeatMembers = Number(r.repeatMembers ?? 0);
    const prevRepeatMembers = Number(r.prevRepeatMembers ?? 0);
    const returningVisitDays = Number(r.returningVisitDays ?? 0);
    const prevReturningVisitDays = Number(r.prevReturningVisitDays ?? 0);
    const pointsIssued = Number(r.pointsIssued ?? 0);
    const prevPointsIssued = Number(r.prevPointsIssued ?? 0);
    const rpcDormant = Number(r.dormant ?? dormantCount);

    return {
      source: "rpc",
      from,
      to,
      prevFrom,
      prevTo,
      days: spanDays,
      program,
      programTarget,
      egpPerPoint,
      activeCardFilter: cardFilter,
      cardCounts,
      totalMembers: Number(r.totalMembers ?? filteredMembers.length),
      prevTotalMembers: Number(r.prevTotalMembers ?? 0),
      activeMembers,
      prevActiveMembers,
      newJoined: Number(r.newJoined ?? 0),
      newStamped: Number(r.newStamped ?? 0),
      prevNewJoined: Number(r.prevNewJoined ?? 0),
      dormant: rpcDormant,
      prevDormant: Number(r.prevDormant ?? 0),
      visitDays,
      prevVisitDays,
      repeatRate: activeMembers > 0 ? Math.round((repeatMembers / activeMembers) * 100) : 0,
      prevRepeatRate:
        prevActiveMembers > 0 ? Math.round((prevRepeatMembers / prevActiveMembers) * 100) : 0,
      visitsPerMember: activeMembers > 0 ? round1(visitDays / activeMembers) : 0,
      prevVisitsPerMember:
        prevActiveMembers > 0 ? round1(prevVisitDays / prevActiveMembers) : 0,
      returningShare:
        visitDays > 0 ? Math.round((returningVisitDays / visitDays) * 100) : 0,
      prevReturningShare:
        prevVisitDays > 0 ? Math.round((prevReturningVisitDays / prevVisitDays) * 100) : 0,
      lastVisitDate: (r.lastVisitDate as string | null) ?? null,
      actions: {
        oneStepAway: { count: oneStepCount, reachable: oneStepReachable },
        rewardWaiting: { count: waitingCount, reachable: waitingReachable },
        dormant21: { count: rpcDormant, reachable: dormantReachable },
      },
      daily: Array.isArray(r.daily) ? (r.daily as AnalyticsV1DailyPoint[]) : [],
      weekdays: Array.isArray(r.weekdays) ? (r.weekdays as AnalyticsV1WeekdayPoint[]) : [],
      hours: Array.isArray(r.hours) ? (r.hours as AnalyticsV1HourPoint[]) : [],
      rewardsEarned:
        program === "points"
          ? pointsTarget > 0
            ? Math.floor(pointsIssued / pointsTarget)
            : 0
          : stampsTarget > 0
          ? Math.floor(pointsIssued / stampsTarget)
          : 0,
      prevRewardsEarned:
        program === "points"
          ? pointsTarget > 0
            ? Math.floor(prevPointsIssued / pointsTarget)
            : 0
          : stampsTarget > 0
          ? Math.floor(prevPointsIssued / stampsTarget)
          : 0,
      rewardsRedeemed: Number(r.rewardsRedeemed ?? 0),
      prevRewardsRedeemed: Number(r.prevRewardsRedeemed ?? 0),
      rewardsWaiting: waitingCount,
      pointsIssued,
      prevPointsIssued,
      pointsRedeemed: Number(r.pointsRedeemed ?? 0),
      outstandingPoints: Number(r.outstandingPoints ?? outstandingPointsFallback),
      staff: Array.isArray(r.staff) ? (r.staff as AnalyticsV1StaffRow[]) : [],
      fraudFlags,
      recent: Array.isArray(r.recent) ? (r.recent as AnalyticsV1RecentItem[]) : [],
    };
  }

  // Safe fallback when SQL RPC is not yet installed:
  // Uses exact range events + targeted pre-range existence query for active members
  // so Returning Share is still accurate without loading 20k raw events.
  const memberVisitDaysInRange = new Map<string, Set<string>>();
  const memberVisitDaysPrev = new Map<string, Set<string>>();
  const dailyMap = new Map<string, number>();
  for (const k of keys) dailyMap.set(k, 0);
  const weekdayMap = new Map<number, number>();
  for (const d of WEEK_ORDER) weekdayMap.set(d, 0);
  const hourMap: Record<HourBandKey, number> = {
    before12: 0,
    "12to4": 0,
    "4to8": 0,
    after8: 0,
  };
  const staffMap = new Map<string, { earns: number; redeems: number }>();

  let pointsIssued = 0;
  let prevPointsIssued = 0;
  let rewardsRedeemed = 0;
  let prevRewardsRedeemed = 0;
  let pointsRedeemed = 0;

  for (const ev of rangeEvents) {
    if (ev.staff_label === "system") continue;
    const dk = dayKey(ev.created_at);
    const inCur = dk >= from && dk <= to;
    const inPrev = dk >= prevFrom && dk <= prevTo;
    if (!inCur && !inPrev) continue;

    const isPositiveStamp =
      ev.kind === "stamp" &&
      (ev.delta === null || ev.delta === undefined || Number(ev.delta) > 0);
    const isRedeem = ev.kind === "redeem";

    if (isPositiveStamp) {
      const amt = Math.max(1, Number(ev.delta ?? 1) || 1);
      if (inCur) {
        pointsIssued += amt;
        let set = memberVisitDaysInRange.get(ev.member_id);
        if (!set) {
          set = new Set<string>();
          memberVisitDaysInRange.set(ev.member_id, set);
        }
        if (!set.has(dk)) {
          set.add(dk);
          dailyMap.set(dk, (dailyMap.get(dk) ?? 0) + 1);
          const wd = dayOfWeekUtc(dk);
          weekdayMap.set(wd, (weekdayMap.get(wd) ?? 0) + 1);
        }
        const band = bandForHour(cairoHourOf(ev.created_at));
        hourMap[band] += 1;
      } else if (inPrev) {
        prevPointsIssued += amt;
        let set = memberVisitDaysPrev.get(ev.member_id);
        if (!set) {
          set = new Set<string>();
          memberVisitDaysPrev.set(ev.member_id, set);
        }
        set.add(dk);
      }
    } else if (isRedeem) {
      if (inCur) {
        rewardsRedeemed += 1;
        pointsRedeemed += Math.abs(Number(ev.delta ?? 0) || 0);
      } else if (inPrev) {
        prevRewardsRedeemed += 1;
      }
    }

    if (inCur && (isPositiveStamp || isRedeem)) {
      const { staff: pinLabel } = splitStaffBranch((ev.staff_label || "staff").trim() || "staff");
      const row = staffMap.get(pinLabel) || { earns: 0, redeems: 0 };
      if (isPositiveStamp) row.earns += 1;
      if (isRedeem) row.redeems += 1;
      staffMap.set(pinLabel, row);
    }
  }

  // Targeted check: which active members in [from, to] had a stamp strictly before `from`?
  const activeIds = Array.from(memberVisitDaysInRange.keys());
  const hadPriorVisit = new Set<string>();
  if (activeIds.length > 0) {
    const fromBoundaryIso = new Date(`${from}T00:00:00+02:00`).toISOString();
    const { data: priorRows } = await supabase
      .from("stamp_events")
      .select("member_id")
      .eq("shop_id", shop.id)
      .eq("kind", "stamp")
      .in("member_id", activeIds)
      .lt("created_at", fromBoundaryIso);
    for (const r of (priorRows as Array<{ member_id: string }> | null) || []) {
      hadPriorVisit.add(r.member_id);
    }
  }

  let visitDays = 0;
  let repeatMembers = 0;
  let returningVisitDays = 0;
  for (const [mId, daysSet] of memberVisitDaysInRange.entries()) {
    visitDays += daysSet.size;
    if (daysSet.size >= 2) repeatMembers += 1;
    if (hadPriorVisit.has(mId)) {
      returningVisitDays += daysSet.size;
    } else if (daysSet.size >= 2) {
      returningVisitDays += daysSet.size - 1;
    }
  }

  let prevVisitDays = 0;
  let prevRepeatMembers = 0;
  for (const daysSet of memberVisitDaysPrev.values()) {
    prevVisitDays += daysSet.size;
    if (daysSet.size >= 2) prevRepeatMembers += 1;
  }

  const activeMembers = memberVisitDaysInRange.size;
  const prevActiveMembers = memberVisitDaysPrev.size;

  const totalMembers = filteredMembers.filter(
    (m) => !m.created_at || dayKey(m.created_at) <= to
  ).length;
  const prevTotalMembers = filteredMembers.filter(
    (m) => m.created_at && dayKey(m.created_at) <= prevTo
  ).length;

  const newJoined = filteredMembers.filter((m) => {
    if (!m.created_at) return false;
    const dk = dayKey(m.created_at);
    return dk >= from && dk <= to;
  }).length;
  const prevNewJoined = filteredMembers.filter((m) => {
    if (!m.created_at) return false;
    const dk = dayKey(m.created_at);
    return dk >= prevFrom && dk <= prevTo;
  }).length;

  const newStamped = activeIds.filter((id) => !hadPriorVisit.has(id)).length;

  let lastVisitDate: string | null = null;
  for (const m of filteredMembers) {
    if (!m.last_visit_at) continue;
    const dk = dayKey(m.last_visit_at);
    if (dk && (!lastVisitDate || dk > lastVisitDate)) lastVisitDate = dk;
  }

  const recent: AnalyticsV1RecentItem[] = rangeEvents
    .filter((e) => {
      if (e.staff_label === "system") return false;
      const dk = dayKey(e.created_at);
      if (dk < from || dk > to) return false;
      return (
        e.kind === "redeem" ||
        (e.kind === "stamp" && (e.delta === null || e.delta === undefined || Number(e.delta) > 0))
      );
    })
    .slice(0, 40)
    .map((e, idx) => ({
      key: `${e.member_id}-${e.created_at}-${idx}`,
      memberId: e.member_id,
      name: nameById.get(e.member_id) || "—",
      kind: e.kind === "redeem" ? "redeem" : "stamp",
      program: programByMember.get(e.member_id) ?? program,
      delta: Number(e.delta ?? 0) || 0,
      staffLabel: (e.staff_label || "staff").trim() || "staff",
      when: e.created_at,
    }));

  return {
    source: "fallback",
    from,
    to,
    prevFrom,
    prevTo,
    days: spanDays,
    program,
    programTarget,
    egpPerPoint,
    activeCardFilter: cardFilter,
    cardCounts,
    totalMembers,
    prevTotalMembers,
    activeMembers,
    prevActiveMembers,
    newJoined,
    newStamped,
    prevNewJoined,
    dormant: dormantCount,
    prevDormant: 0,
    visitDays,
    prevVisitDays,
    repeatRate: activeMembers > 0 ? Math.round((repeatMembers / activeMembers) * 100) : 0,
    prevRepeatRate:
      prevActiveMembers > 0 ? Math.round((prevRepeatMembers / prevActiveMembers) * 100) : 0,
    visitsPerMember: activeMembers > 0 ? round1(visitDays / activeMembers) : 0,
    prevVisitsPerMember:
      prevActiveMembers > 0 ? round1(prevVisitDays / prevActiveMembers) : 0,
    returningShare:
      visitDays > 0 ? Math.round((returningVisitDays / visitDays) * 100) : 0,
    prevReturningShare: 0,
    lastVisitDate,
    actions: {
      oneStepAway: { count: oneStepCount, reachable: oneStepReachable },
      rewardWaiting: { count: waitingCount, reachable: waitingReachable },
      dormant21: { count: dormantCount, reachable: dormantReachable },
    },
    daily: keys.map((k) => ({ key: k, visitDays: dailyMap.get(k) ?? 0 })),
    weekdays: WEEK_ORDER.map((d) => ({ day: d, visitDays: weekdayMap.get(d) ?? 0 })),
    hours: [
      { band: "before12", count: hourMap.before12 },
      { band: "12to4", count: hourMap["12to4"] },
      { band: "4to8", count: hourMap["4to8"] },
      { band: "after8", count: hourMap.after8 },
    ],
    rewardsEarned:
      program === "points"
        ? pointsTarget > 0
          ? Math.floor(pointsIssued / pointsTarget)
          : 0
        : stampsTarget > 0
        ? Math.floor(pointsIssued / stampsTarget)
        : 0,
    prevRewardsEarned:
      program === "points"
        ? pointsTarget > 0
          ? Math.floor(prevPointsIssued / pointsTarget)
          : 0
        : stampsTarget > 0
        ? Math.floor(prevPointsIssued / stampsTarget)
        : 0,
    rewardsRedeemed,
    prevRewardsRedeemed,
    rewardsWaiting: waitingCount,
    pointsIssued,
    prevPointsIssued,
    pointsRedeemed,
    outstandingPoints: outstandingPointsFallback,
    staff: Array.from(staffMap.entries())
      .map(([label, c]) => ({
        label,
        earns: c.earns,
        redeems: c.redeems,
        total: c.earns + c.redeems,
      }))
      .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label)),
    fraudFlags,
    recent,
  };
}
