/**
 * Typed structured extensions stored inside the existing `shops.card_messages`
 * JSONB column so growth, back-of-card links, Happy Hour, and scheduled messages
 * work immediately on production without blocking on SQL schema migrations.
 *
 * All helpers are pure and safe against malformed or empty JSONB values.
 */

export interface ShopGrowthConfig {
  googleReviewUrl: string;
  shopPhone: string;
  instagramUrl: string;
  referralEnabled: boolean;
  /** Bonus stamps or points awarded to the referrer when a friend joins. */
  referralBonus: number;
  /** Optional custom lock-screen message shown when customer is near the shop. */
  nearbyMessage: string;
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
export type ScheduledStatus = "pending" | "sent" | "failed" | "cancelled";

export interface ScheduledMessageItem {
  id: string;
  segment: ScheduledSegment;
  text: string;
  query?: string;
  scheduledFor: string;
  status: ScheduledStatus;
  createdAt: string;
  sentAt?: string;
  sentCount?: number;
  failedCount?: number;
  error?: string;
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
    referralEnabled: Boolean(g.referralEnabled),
    referralBonus,
    nearbyMessage:
      typeof g.nearbyMessage === "string" ? g.nearbyMessage.trim().slice(0, 140) : "",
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
        status !== "sent" &&
        status !== "failed" &&
        status !== "cancelled")
    ) {
      continue;
    }
    items.push({
      id,
      segment: seg,
      text,
      query: typeof e.query === "string" ? e.query : undefined,
      scheduledFor,
      status,
      createdAt:
        typeof e.createdAt === "string" ? e.createdAt : new Date().toISOString(),
      sentAt: typeof e.sentAt === "string" ? e.sentAt : undefined,
      sentCount: typeof e.sentCount === "number" ? e.sentCount : undefined,
      failedCount: typeof e.failedCount === "number" ? e.failedCount : undefined,
      error: typeof e.error === "string" ? e.error : undefined,
    });
  }
  return items.sort(
    (a, b) =>
      new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime()
  );
}

export function mergeCardMessages(
  existing: unknown,
  patch: {
    growth?: Partial<ShopGrowthConfig>;
    happyHour?: Partial<HappyHourConfig>;
    scheduledMessages?: ScheduledMessageItem[];
  },
  defaultUnit: "stamps" | "points" = "stamps"
): Record<string, unknown> {
  const root = { ...asRecord(existing) };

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

  return root;
}
