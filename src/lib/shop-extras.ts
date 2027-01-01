/**
 * Typed structured extensions stored inside the existing `shops.card_messages`
 * JSONB column so growth, back-of-card links, Happy Hour, and scheduled messages
 * work immediately on production without blocking on SQL schema migrations.
 *
 * All helpers are pure and safe against malformed or empty JSONB values.
 */

export type NotificationLang = "ar" | "en";

export type BusinessCategory =
  | "general"
  | "cafe"
  | "restaurant"
  | "barber"
  | "salon"
  | "car_wash"
  | "bakery"
  | "gym";

export interface BusinessCategoryOption {
  id: BusinessCategory;
  icon: string;
  labelAr: string;
  labelEn: string;
}

export const BUSINESS_CATEGORIES: readonly BusinessCategoryOption[] = [
  { id: "cafe", icon: "☕", labelAr: "كافيه / قهوة", labelEn: "Café / Coffee" },
  { id: "restaurant", icon: "🍔", labelAr: "مطعم / أكل", labelEn: "Restaurant / Food" },
  { id: "barber", icon: "💈", labelAr: "حلاق / صالون رجالي", labelEn: "Barbershop" },
  { id: "salon", icon: "💅", labelAr: "بيوتي سنتر / صالون", labelEn: "Beauty Salon / Spa" },
  { id: "car_wash", icon: "🚗", labelAr: "مغسلة سيارات", labelEn: "Car Wash / Detailing" },
  { id: "bakery", icon: "🥐", labelAr: "حلويات / مخبوزات", labelEn: "Bakery / Desserts" },
  { id: "gym", icon: "💪", labelAr: "جيم / رياضة", labelEn: "Gym / Fitness" },
  { id: "general", icon: "🛍️", labelAr: "نشاط عام / متجر", labelEn: "General / Retail" },
];

const VALID_BUSINESS_CATEGORIES = new Set<string>(
  BUSINESS_CATEGORIES.map((c) => c.id)
);

export interface ShopBranch {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  nearbyMessage?: string;
}

export interface AntiFraudConfig {
  enabled: boolean;
  /** 0 = unlimited per day */
  maxPerDay: number;
  /** 0 = no cooldown */
  cooldownMinutes: number;
}

export interface BirthdayConfig {
  enabled: boolean;
  message: string;
  /** Bonus stamps or points awarded on birthday (0 = message only). */
  bonus: number;
}

export type VipTierLevel = "bronze" | "silver" | "gold";

export interface VipTiersConfig {
  enabled: boolean;
  silverAt: number;
  goldAt: number;
  silverPerk: string;
  goldPerk: string;
}

export interface VipTierStatus {
  level: VipTierLevel;
  labelAr: string;
  labelEn: string;
  perk: string;
  colors: { bg: string; fg: string; label: string } | null;
}

export interface ShopGrowthConfig {
  googleReviewUrl: string;
  shopPhone: string;
  instagramUrl: string;
  menuUrl: string;
  referralEnabled: boolean;
  /** Bonus stamps or points awarded to the referrer when a friend joins. */
  referralBonus: number;
  /** Optional custom lock-screen message shown when customer is near the shop. */
  nearbyMessage: string;
}

export interface ReviewShieldConfig {
  enabled: boolean;
}

export interface PrivateFeedbackItem {
  id: string;
  memberId: string;
  memberName: string;
  memberPhone?: string;
  rating: number; // 1..3
  comment: string;
  createdAt: string;
  resolved?: boolean;
}

export type SpinSliceType = "bonus" | "perk" | "none";

export interface SpinWheelSlice {
  id: string;
  label: string;
  type: SpinSliceType;
  amount: number;
  color?: string;
}

export interface SpinWheelConfig {
  enabled: boolean;
  slices: SpinWheelSlice[];
}

export interface HappyHourConfig {
  enabled: boolean;
  multiplier: 2;
  /** 0..23 in Africa/Cairo */
  startHour: number;
  /** 0..23 in Africa/Cairo (exclusive; supports overnight ranges like 22..2) */
  endHour: number;
}

export type ScheduledSegment = "all" | "lapsed" | "near" | "one";
export type ScheduledStatus = "pending" | "sending" | "sent" | "failed" | "cancelled";

export interface ScheduledMessageItem {
  id: string;
  segment: ScheduledSegment;
  text: string;
  query?: string;
  scheduledFor: string;
  status: ScheduledStatus;
  createdAt: string;
  startedAt?: string;
  sentAt?: string;
  sentCount?: number;
  failedCount?: number;
  unreachableCount?: number;
  unreachableReasons?: Record<string, number>;
  error?: string;
}

export interface AutomationRunInfo {
  lastRunAt?: string;
  sent?: number;
  failed?: number;
  unreachable?: number;
  processed?: number;
}

export interface AutomationRunsState {
  comeback?: AutomationRunInfo;
  birthday?: AutomationRunInfo;
  scheduled?: AutomationRunInfo;
}

function asRecord(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return {};
}

export function cleanHttpsUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

export function cleanWhatsappDigits(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return "";
  // Normalize Egyptian local mobile numbers (01xxxxxxxxx -> 201xxxxxxxxx)
  if (digits.length === 11 && digits.startsWith("01")) {
    return `2${digits}`;
  }
  return digits;
}

export function parseShopGrowth(
  cardMessages: unknown,
  defaultUnit: "stamps" | "points" = "stamps"
): ShopGrowthConfig {
  const root = asRecord(cardMessages);
  const g = asRecord(root.growth);
  const defaultBonus = defaultUnit === "points" ? 10 : 1;
  const maxBonus = defaultUnit === "points" ? 500 : 5;
  const rawBonus = Number(g.referralBonus);
  const referralBonus =
    Number.isFinite(rawBonus) && rawBonus >= 1
      ? Math.min(maxBonus, Math.round(rawBonus))
      : defaultBonus;

  return {
    googleReviewUrl: cleanHttpsUrl(g.googleReviewUrl),
    shopPhone: typeof g.shopPhone === "string" ? g.shopPhone.trim().slice(0, 24) : "",
    instagramUrl: cleanHttpsUrl(g.instagramUrl),
    menuUrl: cleanHttpsUrl(g.menuUrl),
    referralEnabled: Boolean(g.referralEnabled),
    referralBonus,
    nearbyMessage:
      typeof g.nearbyMessage === "string" ? g.nearbyMessage.trim().slice(0, 140) : "",
  };
}

export function parseReviewShield(cardMessages: unknown): ReviewShieldConfig {
  const root = asRecord(cardMessages);
  const rs = asRecord(root.reviewShield);
  return {
    enabled: rs.enabled !== false,
  };
}

export function parsePrivateFeedback(cardMessages: unknown): PrivateFeedbackItem[] {
  const root = asRecord(cardMessages);
  const raw = root.privateFeedback;
  if (!Array.isArray(raw)) return [];
  const items: PrivateFeedbackItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const e = entry as Record<string, unknown>;
    const id = typeof e.id === "string" ? e.id.trim() : "";
    const memberId = typeof e.memberId === "string" ? e.memberId.trim() : "";
    const ratingNum = Number(e.rating);
    if (!id || !memberId || !Number.isFinite(ratingNum)) continue;
    const rating = Math.max(1, Math.min(3, Math.round(ratingNum)));
    items.push({
      id: id.slice(0, 60),
      memberId: memberId.slice(0, 64),
      memberName:
        typeof e.memberName === "string" && e.memberName.trim()
          ? e.memberName.trim().slice(0, 80)
          : "Customer",
      ...(typeof e.memberPhone === "string" && e.memberPhone.trim()
        ? { memberPhone: e.memberPhone.trim().slice(0, 30) }
        : {}),
      rating,
      comment: typeof e.comment === "string" ? e.comment.trim().slice(0, 500) : "",
      createdAt:
        typeof e.createdAt === "string" && e.createdAt.trim()
          ? e.createdAt.trim()
          : new Date().toISOString(),
      resolved: Boolean(e.resolved),
    });
  }
  return items
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 100);
}

export function parseRoiAvgCheckEgp(
  cardMessages: unknown,
  stampValueEgp?: number | string | null
): number {
  const root = asRecord(cardMessages);
  const fromJson = Number(root.roiAvgCheckEgp);
  if (Number.isFinite(fromJson) && fromJson >= 10) {
    return Math.min(50000, Math.round(fromJson));
  }
  const fromCol = stampValueEgp != null ? Number(stampValueEgp) : NaN;
  if (Number.isFinite(fromCol) && fromCol >= 10) {
    return Math.min(50000, Math.round(fromCol));
  }
  return 150;
}

const DEFAULT_SLICE_COLORS = [
  "#A8532A",
  "#262C36",
  "#C98963",
  "#1F7A4D",
  "#8C3F1E",
  "#4A5568",
  "#B5653B",
  "#1C1917",
];

export function defaultSpinSlices(
  defaultUnit: "stamps" | "points" = "stamps"
): SpinWheelSlice[] {
  if (defaultUnit === "points") {
    return [
      { id: "s1", label: "+15 نقطة هدية 🎉", type: "bonus", amount: 15, color: DEFAULT_SLICE_COLORS[0] },
      { id: "s2", label: "حظ أوفر المرة الجاية ☕", type: "none", amount: 0, color: DEFAULT_SLICE_COLORS[1] },
      { id: "s3", label: "+30 نقطة هدية 🔥", type: "bonus", amount: 30, color: DEFAULT_SLICE_COLORS[2] },
      { id: "s4", label: "خصم 10% على طلبك الجاي 🎁", type: "perk", amount: 0, color: DEFAULT_SLICE_COLORS[3] },
      { id: "s5", label: "+10 نقط هدية ⭐", type: "bonus", amount: 10, color: DEFAULT_SLICE_COLORS[4] },
      { id: "s6", label: "إضافة مجانية على مشروبك ✨", type: "perk", amount: 0, color: DEFAULT_SLICE_COLORS[5] },
    ];
  }
  return [
    { id: "s1", label: "+1 ختم هدية 🎉", type: "bonus", amount: 1, color: DEFAULT_SLICE_COLORS[0] },
    { id: "s2", label: "حظ أوفر المرة الجاية ☕", type: "none", amount: 0, color: DEFAULT_SLICE_COLORS[1] },
    { id: "s3", label: "+2 أختام هدية 🔥", type: "bonus", amount: 2, color: DEFAULT_SLICE_COLORS[2] },
    { id: "s4", label: "خصم 10% على طلبك الجاي 🎁", type: "perk", amount: 0, color: DEFAULT_SLICE_COLORS[3] },
    { id: "s5", label: "+1 ختم هدية ⭐", type: "bonus", amount: 1, color: DEFAULT_SLICE_COLORS[4] },
    { id: "s6", label: "إضافة مجانية على مشروبك ✨", type: "perk", amount: 0, color: DEFAULT_SLICE_COLORS[5] },
  ];
}

function normalizeSpinSlices(
  rawList: unknown,
  defaultUnit: "stamps" | "points"
): SpinWheelSlice[] {
  const maxBonus = defaultUnit === "points" ? 200 : 5;
  if (!Array.isArray(rawList)) return defaultSpinSlices(defaultUnit);
  const slices: SpinWheelSlice[] = [];
  for (let i = 0; i < rawList.length && slices.length < 8; i += 1) {
    const e = asRecord(rawList[i]);
    const label = typeof e.label === "string" ? e.label.trim().slice(0, 60) : "";
    if (!label) continue;
    const type: SpinSliceType =
      e.type === "bonus" || e.type === "perk" || e.type === "none"
        ? e.type
        : "perk";
    const rawAmt = Number(e.amount);
    const amount =
      type === "bonus" && Number.isFinite(rawAmt) && rawAmt >= 1
        ? Math.min(maxBonus, Math.round(rawAmt))
        : type === "bonus"
          ? defaultUnit === "points"
            ? 10
            : 1
          : 0;
    const color =
      typeof e.color === "string" && /^#[0-9a-fA-F]{6}$/.test(e.color.trim())
        ? e.color.trim()
        : DEFAULT_SLICE_COLORS[slices.length % DEFAULT_SLICE_COLORS.length];
    const id =
      typeof e.id === "string" && e.id.trim()
        ? e.id.trim().slice(0, 32)
        : `s_${slices.length + 1}`;
    slices.push({ id, label, type, amount, color });
  }
  return slices.length >= 2 ? slices : defaultSpinSlices(defaultUnit);
}

export function parseSpinWheel(
  cardMessages: unknown,
  defaultUnit: "stamps" | "points" = "stamps"
): SpinWheelConfig {
  const root = asRecord(cardMessages);
  const sw = asRecord(root.spinWheel);
  return {
    enabled: Boolean(sw.enabled),
    slices: normalizeSpinSlices(sw.slices, defaultUnit),
  };
}

function clampHour(raw: unknown, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(23, Math.floor(n)));
}

export function parseHappyHour(cardMessages: unknown): HappyHourConfig {
  const root = asRecord(cardMessages);
  const h = asRecord(root.happyHour);
  return {
    enabled: Boolean(h.enabled),
    multiplier: 2,
    startHour: clampHour(h.startHour, 14),
    endHour: clampHour(h.endHour, 17),
  };
}

const cairoHourFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: "Africa/Cairo",
  hour: "numeric",
  hour12: false,
});

export function currentCairoHour(now: Date = new Date()): number {
  const raw = cairoHourFmt.format(now);
  const n = Number(raw);
  if (!Number.isFinite(n)) return now.getUTCHours();
  return n === 24 ? 0 : n;
}

/**
 * True when Happy Hour is enabled and the current Africa/Cairo hour falls in
 * [startHour, endHour). Supports overnight spans (e.g. 22 -> 2) and full-day
 * when startHour === endHour.
 */
export function isHappyHourActive(
  cfg: HappyHourConfig,
  now: Date = new Date()
): boolean {
  if (!cfg.enabled) return false;
  const hour = currentCairoHour(now);
  if (cfg.startHour === cfg.endHour) return true;
  if (cfg.startHour < cfg.endHour) {
    return hour >= cfg.startHour && hour < cfg.endHour;
  }
  return hour >= cfg.startHour || hour < cfg.endHour;
}

export function formatHourLabel(hour: number, lang: "en" | "ar"): string {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const isPm = h >= 12;
  if (lang === "ar") {
    return `${h12}:00 ${isPm ? "م" : "ص"}`;
  }
  return `${h12}:00 ${isPm ? "PM" : "AM"}`;
}

function parseUnreachableReasons(raw: unknown): Record<string, number> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) out[k] = Math.round(n);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function parseScheduledMessages(
  cardMessages: unknown
): ScheduledMessageItem[] {
  const root = asRecord(cardMessages);
  const raw = root.scheduledMessages;
  if (!Array.isArray(raw)) return [];
  const items: ScheduledMessageItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const e = entry as Record<string, unknown>;
    const id = typeof e.id === "string" ? e.id : "";
    const text = typeof e.text === "string" ? e.text : "";
    const scheduledFor = typeof e.scheduledFor === "string" ? e.scheduledFor : "";
    const seg = e.segment;
    const status = e.status;
    if (
      !id ||
      !text ||
      !scheduledFor ||
      (seg !== "all" && seg !== "lapsed" && seg !== "near" && seg !== "one") ||
      (status !== "pending" &&
        status !== "sending" &&
        status !== "sent" &&
        status !== "failed" &&
        status !== "cancelled")
    ) {
      continue;
    }
    const unreachableReasons = parseUnreachableReasons(e.unreachableReasons);
    items.push({
      id,
      segment: seg,
      text,
      query: typeof e.query === "string" ? e.query : undefined,
      scheduledFor,
      status,
      createdAt:
        typeof e.createdAt === "string" ? e.createdAt : new Date().toISOString(),
      startedAt: typeof e.startedAt === "string" ? e.startedAt : undefined,
      sentAt: typeof e.sentAt === "string" ? e.sentAt : undefined,
      sentCount: typeof e.sentCount === "number" ? e.sentCount : undefined,
      failedCount: typeof e.failedCount === "number" ? e.failedCount : undefined,
      unreachableCount:
        typeof e.unreachableCount === "number" ? e.unreachableCount : undefined,
      ...(unreachableReasons ? { unreachableReasons } : {}),
      error: typeof e.error === "string" ? e.error : undefined,
    });
  }
  return items.sort(
    (a, b) =>
      new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime()
  );
}

function parseRunInfo(raw: unknown): AutomationRunInfo | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const info: AutomationRunInfo = {};
  if (typeof r.lastRunAt === "string" && r.lastRunAt.trim()) {
    info.lastRunAt = r.lastRunAt.trim();
  }
  if (typeof r.sent === "number" && Number.isFinite(r.sent)) info.sent = Math.max(0, Math.round(r.sent));
  if (typeof r.failed === "number" && Number.isFinite(r.failed)) info.failed = Math.max(0, Math.round(r.failed));
  if (typeof r.unreachable === "number" && Number.isFinite(r.unreachable)) {
    info.unreachable = Math.max(0, Math.round(r.unreachable));
  }
  if (typeof r.processed === "number" && Number.isFinite(r.processed)) {
    info.processed = Math.max(0, Math.round(r.processed));
  }
  return info.lastRunAt ? info : undefined;
}

export function parseAutomationRuns(cardMessages: unknown): AutomationRunsState {
  const root = asRecord(cardMessages);
  const ar = asRecord(root.automationRuns);
  const comeback = parseRunInfo(ar.comeback);
  const birthday = parseRunInfo(ar.birthday);
  const scheduled = parseRunInfo(ar.scheduled);
  return {
    ...(comeback ? { comeback } : {}),
    ...(birthday ? { birthday } : {}),
    ...(scheduled ? { scheduled } : {}),
  };
}

/**
 * Returns the next scheduled UTC run time (ISO string) matching vercel.json
 * and the 5-minute GitHub Actions scheduled-messages trigger.
 * - comeback & birthday run daily at 09:00 UTC.
 * - scheduled messages run every 5 minutes.
 */
export function nextCronRunIso(
  kind: "comeback" | "birthday" | "scheduled",
  now: Date = new Date()
): string {
  const d = new Date(now.getTime());
  if (kind === "scheduled") {
    const mins = d.getUTCMinutes();
    const nextMin = Math.floor(mins / 5) * 5 + 5;
    d.setUTCSeconds(0, 0);
    d.setUTCMinutes(nextMin);
    return d.toISOString();
  }
  // comeback & birthday both run inside /api/cron/comeback at 09:00 UTC daily.
  d.setUTCHours(9, 0, 0, 0);
  if (d.getTime() <= now.getTime()) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d.toISOString();
}

export function parseNotificationLang(cardMessages: unknown): NotificationLang {
  const root = asRecord(cardMessages);
  return root.notificationLang === "en" ? "en" : "ar";
}

export function parseBusinessCategory(cardMessages: unknown): BusinessCategory {
  const root = asRecord(cardMessages);
  const raw = typeof root.businessCategory === "string" ? root.businessCategory.trim() : "";
  if (VALID_BUSINESS_CATEGORIES.has(raw)) {
    return raw as BusinessCategory;
  }
  return "general";
}

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

function clampRadius(raw: unknown, fallback = 150): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(50, Math.min(1000, Math.round(n)));
}

export function parseShopBranches(shop: {
  card_messages?: unknown;
  latitude?: number | string | null;
  longitude?: number | string | null;
  radius_meters?: number | string | null;
  name?: string | null;
}): ShopBranch[] {
  const root = asRecord(shop.card_messages);
  const rawList = root.branches;
  if (Array.isArray(rawList)) {
    const branches: ShopBranch[] = [];
    for (let i = 0; i < rawList.length && branches.length < 10; i += 1) {
      const entry = asRecord(rawList[i]);
      const lat = Number(entry.latitude);
      const lng = Number(entry.longitude);
      if (!isValidLatLng(lat, lng)) continue;
      const id =
        typeof entry.id === "string" && entry.id.trim()
          ? entry.id.trim().slice(0, 40)
          : `b_${i + 1}`;
      const name =
        typeof entry.name === "string" && entry.name.trim()
          ? entry.name.trim().slice(0, 60)
          : `Branch ${i + 1}`;
      const nearbyMessage =
        typeof entry.nearbyMessage === "string"
          ? entry.nearbyMessage.trim().slice(0, 140)
          : "";
      branches.push({
        id,
        name,
        latitude: lat,
        longitude: lng,
        radiusMeters: clampRadius(entry.radiusMeters, 150),
        ...(nearbyMessage ? { nearbyMessage } : {}),
      });
    }
    return branches;
  }

  const lat = shop.latitude != null ? Number(shop.latitude) : NaN;
  const lng = shop.longitude != null ? Number(shop.longitude) : NaN;
  if (!isValidLatLng(lat, lng)) return [];
  const growth = parseShopGrowth(shop.card_messages);
  return [
    {
      id: "main",
      name: (shop.name || "Main Branch").trim().slice(0, 60) || "Main Branch",
      latitude: lat,
      longitude: lng,
      radiusMeters: clampRadius(shop.radius_meters, 150),
      ...(growth.nearbyMessage ? { nearbyMessage: growth.nearbyMessage } : {}),
    },
  ];
}

export function parseAntiFraud(cardMessages: unknown): AntiFraudConfig {
  const root = asRecord(cardMessages);
  const af = asRecord(root.antiFraud);
  const rawMax = af.maxPerDay !== undefined ? Number(af.maxPerDay) : 2;
  const rawCooldown =
    af.cooldownMinutes !== undefined ? Number(af.cooldownMinutes) : 60;
  return {
    enabled: Boolean(af.enabled),
    maxPerDay: Number.isFinite(rawMax)
      ? Math.max(0, Math.min(20, Math.round(rawMax)))
      : 2,
    cooldownMinutes: Number.isFinite(rawCooldown)
      ? Math.max(0, Math.min(1440, Math.round(rawCooldown)))
      : 60,
  };
}

export function parseBirthdayConfig(
  cardMessages: unknown,
  defaultUnit: "stamps" | "points" = "stamps"
): BirthdayConfig {
  const root = asRecord(cardMessages);
  const b = asRecord(root.birthday);
  const fallbackBonus = defaultUnit === "points" ? 20 : 1;
  const maxBonus = defaultUnit === "points" ? 500 : 10;
  const rawBonus = b.bonus !== undefined ? Number(b.bonus) : fallbackBonus;
  return {
    enabled: Boolean(b.enabled),
    message: typeof b.message === "string" ? b.message.trim().slice(0, 240) : "",
    bonus: Number.isFinite(rawBonus)
      ? Math.max(0, Math.min(maxBonus, Math.round(rawBonus)))
      : fallbackBonus,
  };
}

export function parseVipTiers(
  cardMessages: unknown,
  defaultUnit: "stamps" | "points" = "stamps"
): VipTiersConfig {
  const root = asRecord(cardMessages);
  const v = asRecord(root.vip);
  const defaultSilver = defaultUnit === "points" ? 200 : 10;
  const defaultGold = defaultUnit === "points" ? 500 : 25;
  const rawSilver = Number(v.silverAt);
  const rawGold = Number(v.goldAt);
  const silverAt =
    Number.isFinite(rawSilver) && rawSilver >= 1
      ? Math.min(100000, Math.round(rawSilver))
      : defaultSilver;
  const goldAtBase =
    Number.isFinite(rawGold) && rawGold >= 2
      ? Math.min(1000000, Math.round(rawGold))
      : defaultGold;
  const goldAt = goldAtBase > silverAt ? goldAtBase : silverAt + (defaultUnit === "points" ? 100 : 5);
  return {
    enabled: Boolean(v.enabled),
    silverAt,
    goldAt,
    silverPerk:
      typeof v.silverPerk === "string" ? v.silverPerk.trim().slice(0, 100) : "",
    goldPerk:
      typeof v.goldPerk === "string" ? v.goldPerk.trim().slice(0, 100) : "",
  };
}

export function resolveVipTier(
  cfg: VipTiersConfig,
  lifetimeCount: number
): VipTierStatus | null {
  if (!cfg.enabled) return null;
  const total = Math.max(0, Math.round(Number(lifetimeCount) || 0));
  if (total >= cfg.goldAt) {
    return {
      level: "gold",
      labelAr: "VIP ذهبي 👑",
      labelEn: "Gold VIP 👑",
      perk: cfg.goldPerk,
      colors: { bg: "#1A150E", fg: "#F7D98C", label: "#D4AF37" },
    };
  }
  if (total >= cfg.silverAt) {
    return {
      level: "silver",
      labelAr: "VIP فضي ⭐",
      labelEn: "Silver VIP ⭐",
      perk: cfg.silverPerk,
      colors: { bg: "#262C36", fg: "#F3F6FA", label: "#B8C4D4" },
    };
  }
  return {
    level: "bronze",
    labelAr: "برونزي",
    labelEn: "Bronze",
    perk: "",
    colors: null,
  };
}

const BRANCH_SEP = " · ";

export function formatStaffBranch(staff: string, branch?: string | null): string {
  const cleanStaff = (staff || "staff").trim() || "staff";
  const cleanBranch = (branch || "").trim();
  if (!cleanBranch) return cleanStaff.slice(0, 60);
  return `${cleanStaff}${BRANCH_SEP}${cleanBranch}`.slice(0, 60);
}

export function splitStaffBranch(rawLabel: string | null | undefined): {
  staff: string;
  branch: string | null;
} {
  const raw = (rawLabel || "").trim();
  if (!raw) return { staff: "staff", branch: null };
  const idx = raw.indexOf(BRANCH_SEP);
  if (idx === -1) return { staff: raw, branch: null };
  const staff = raw.slice(0, idx).trim() || "staff";
  const branch = raw.slice(idx + BRANCH_SEP.length).trim() || null;
  return { staff, branch };
}

export function mergeCardMessages(
  existing: unknown,
  patch: {
    growth?: Partial<ShopGrowthConfig>;
    happyHour?: Partial<HappyHourConfig>;
    scheduledMessages?: ScheduledMessageItem[];
    automationRuns?: Partial<AutomationRunsState>;
    notificationLang?: NotificationLang;
    businessCategory?: BusinessCategory;
    branches?: ShopBranch[];
    antiFraud?: Partial<AntiFraudConfig>;
    birthday?: Partial<BirthdayConfig>;
    vip?: Partial<VipTiersConfig>;
    reviewShield?: Partial<ReviewShieldConfig>;
    privateFeedback?: PrivateFeedbackItem[];
    roiAvgCheckEgp?: number;
    spinWheel?: Partial<SpinWheelConfig>;
  },
  defaultUnit: "stamps" | "points" = "stamps"
): Record<string, unknown> {
  const root = { ...asRecord(existing) };

  if (patch.notificationLang === "ar" || patch.notificationLang === "en") {
    root.notificationLang = patch.notificationLang;
  }

  if (
    typeof patch.businessCategory === "string" &&
    VALID_BUSINESS_CATEGORIES.has(patch.businessCategory)
  ) {
    root.businessCategory = patch.businessCategory;
  }

  if (patch.branches !== undefined) {
    root.branches = patch.branches
      .filter((b) => isValidLatLng(Number(b.latitude), Number(b.longitude)))
      .slice(0, 10)
      .map((b, i) => {
        const nearbyMessage = (b.nearbyMessage || "").trim().slice(0, 140);
        return {
          id: (b.id || `b_${i + 1}`).trim().slice(0, 40) || `b_${i + 1}`,
          name: (b.name || `Branch ${i + 1}`).trim().slice(0, 60) || `Branch ${i + 1}`,
          latitude: Number(b.latitude),
          longitude: Number(b.longitude),
          radiusMeters: clampRadius(b.radiusMeters, 150),
          ...(nearbyMessage ? { nearbyMessage } : {}),
        };
      });
  }

  if (patch.antiFraud) {
    const prev = parseAntiFraud(existing);
    root.antiFraud = {
      enabled:
        patch.antiFraud.enabled !== undefined
          ? Boolean(patch.antiFraud.enabled)
          : prev.enabled,
      maxPerDay:
        patch.antiFraud.maxPerDay !== undefined
          ? Math.max(0, Math.min(20, Math.round(Number(patch.antiFraud.maxPerDay) || 0)))
          : prev.maxPerDay,
      cooldownMinutes:
        patch.antiFraud.cooldownMinutes !== undefined
          ? Math.max(
              0,
              Math.min(1440, Math.round(Number(patch.antiFraud.cooldownMinutes) || 0))
            )
          : prev.cooldownMinutes,
    };
  }

  if (patch.birthday) {
    const prev = parseBirthdayConfig(existing, defaultUnit);
    const maxBonus = defaultUnit === "points" ? 500 : 10;
    root.birthday = {
      enabled:
        patch.birthday.enabled !== undefined
          ? Boolean(patch.birthday.enabled)
          : prev.enabled,
      message:
        patch.birthday.message !== undefined
          ? String(patch.birthday.message).trim().slice(0, 240)
          : prev.message,
      bonus:
        patch.birthday.bonus !== undefined
          ? Math.max(0, Math.min(maxBonus, Math.round(Number(patch.birthday.bonus) || 0)))
          : prev.bonus,
    };
  }

  if (patch.vip) {
    const prev = parseVipTiers(existing, defaultUnit);
    const silverAt =
      patch.vip.silverAt !== undefined
        ? Math.max(1, Math.min(100000, Math.round(Number(patch.vip.silverAt) || prev.silverAt)))
        : prev.silverAt;
    const goldRaw =
      patch.vip.goldAt !== undefined
        ? Math.max(2, Math.min(1000000, Math.round(Number(patch.vip.goldAt) || prev.goldAt)))
        : prev.goldAt;
    root.vip = {
      enabled:
        patch.vip.enabled !== undefined ? Boolean(patch.vip.enabled) : prev.enabled,
      silverAt,
      goldAt:
        goldRaw > silverAt
          ? goldRaw
          : silverAt + (defaultUnit === "points" ? 100 : 5),
      silverPerk:
        patch.vip.silverPerk !== undefined
          ? String(patch.vip.silverPerk).trim().slice(0, 100)
          : prev.silverPerk,
      goldPerk:
        patch.vip.goldPerk !== undefined
          ? String(patch.vip.goldPerk).trim().slice(0, 100)
          : prev.goldPerk,
    };
  }

  if (patch.growth) {
    const prev = parseShopGrowth(existing, defaultUnit);
    root.growth = {
      ...prev,
      ...patch.growth,
      googleReviewUrl:
        patch.growth.googleReviewUrl !== undefined
          ? cleanHttpsUrl(patch.growth.googleReviewUrl)
          : prev.googleReviewUrl,
      instagramUrl:
        patch.growth.instagramUrl !== undefined
          ? cleanHttpsUrl(patch.growth.instagramUrl)
          : prev.instagramUrl,
      menuUrl:
        patch.growth.menuUrl !== undefined
          ? cleanHttpsUrl(patch.growth.menuUrl)
          : prev.menuUrl,
      shopPhone:
        patch.growth.shopPhone !== undefined
          ? String(patch.growth.shopPhone).trim().slice(0, 24)
          : prev.shopPhone,
      referralEnabled:
        patch.growth.referralEnabled !== undefined
          ? Boolean(patch.growth.referralEnabled)
          : prev.referralEnabled,
      referralBonus:
        patch.growth.referralBonus !== undefined
          ? Math.max(
              1,
              Math.min(
                defaultUnit === "points" ? 500 : 5,
                Math.round(Number(patch.growth.referralBonus) || 1)
              )
            )
          : prev.referralBonus,
      nearbyMessage:
        patch.growth.nearbyMessage !== undefined
          ? String(patch.growth.nearbyMessage).trim().slice(0, 140)
          : prev.nearbyMessage,
    };
  }

  if (patch.happyHour) {
    const prev = parseHappyHour(existing);
    root.happyHour = {
      enabled:
        patch.happyHour.enabled !== undefined
          ? Boolean(patch.happyHour.enabled)
          : prev.enabled,
      multiplier: 2,
      startHour:
        patch.happyHour.startHour !== undefined
          ? clampHour(patch.happyHour.startHour, prev.startHour)
          : prev.startHour,
      endHour:
        patch.happyHour.endHour !== undefined
          ? clampHour(patch.happyHour.endHour, prev.endHour)
          : prev.endHour,
    };
  }

  if (patch.scheduledMessages !== undefined) {
    // Keep at most 50 recent items so the JSONB column stays compact.
    root.scheduledMessages = patch.scheduledMessages.slice(-50);
  }

  if (patch.automationRuns) {
    const prev = parseAutomationRuns(existing);
    root.automationRuns = {
      ...prev,
      ...(patch.automationRuns.comeback ? { comeback: patch.automationRuns.comeback } : {}),
      ...(patch.automationRuns.birthday ? { birthday: patch.automationRuns.birthday } : {}),
      ...(patch.automationRuns.scheduled ? { scheduled: patch.automationRuns.scheduled } : {}),
    };
  }

  if (patch.reviewShield) {
    const prev = parseReviewShield(existing);
    root.reviewShield = {
      enabled:
        patch.reviewShield.enabled !== undefined
          ? Boolean(patch.reviewShield.enabled)
          : prev.enabled,
    };
  }

  if (patch.privateFeedback !== undefined) {
    // Keep at most 100 recent private feedback entries.
    root.privateFeedback = patch.privateFeedback.slice(0, 100);
  }

  if (patch.roiAvgCheckEgp !== undefined) {
    const val = Number(patch.roiAvgCheckEgp);
    if (Number.isFinite(val) && val >= 10) {
      root.roiAvgCheckEgp = Math.min(50000, Math.round(val));
    }
  }

  if (patch.spinWheel) {
    const prev = parseSpinWheel(existing, defaultUnit);
    root.spinWheel = {
      enabled:
        patch.spinWheel.enabled !== undefined
          ? Boolean(patch.spinWheel.enabled)
          : prev.enabled,
      slices:
        patch.spinWheel.slices !== undefined
          ? normalizeSpinSlices(patch.spinWheel.slices, defaultUnit)
          : prev.slices,
    };
  }

  return root;
}
