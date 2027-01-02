"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { revealField } from "@/lib/reveal";
import { ShopSettingsTabs, type SettingsTabKey } from "./ShopSettingsTabs";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n";
import { mapAuthError } from "@/lib/auth-errors";
import {
  BUSINESS_CATEGORIES,
  nextCronRunIso,
  parseAntiFraud,
  parseBirthdayConfig,
  parseBusinessCategory,
  parseNearbyMessage,
  parseNotificationLang,
  parseReviewShield,
  parseShopBranches,
  parseShopGrowth,
  type AutomationRunsState,
  type BusinessCategory,
  type NotificationLang,
} from "@/lib/shop-extras";
import { nearbyDefaultMessage } from "@/lib/card-messages";
import {
  DEFAULT_REWARD_ICON,
  isRewardIcon,
} from "@/lib/reward-icons";

/** Any stored value as a trimmed string, never undefined and never a throw. */
function text(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

interface ShopSettings {
  id: string;
  slug: string;
  name: string;
  brand_color: string;
  logo_url: string | null;
  reward_target: number;
  reward_label: string;
  location_message?: string | null;
  hours?: string | null;
  reward_tiers?: unknown;
  stamp_shape?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  comeback_enabled?: boolean | null;
  comeback_days?: number | string | null;
  comeback_message?: string | null;
  loyalty_mode?: string | null;
  egp_per_point?: number | string | null;
  points_target?: number | string | null;
  card_messages?: unknown;
}

import { copy } from "@/lib/shop-copy";

/**
 * The Supabase browser client, loaded when an account change is actually made.
 * It is the biggest script on these pages and only these two actions need it, so
 * it stays out of the first load and arrives with the click.
 */
async function browserClient() {
  const { createClient } = await import("@/lib/supabase/client");
  return createClient();
}

export function SettingsForm({
  shop,
  ownerEmail,
  section = "settings",
  initialTab = "general",
  automationRuns,
}: {
  shop: ShopSettings;
  ownerEmail: string;
  /**
   * Which blocks this page owns. The card and its design live on Programs, the
   * come-back message lives on Messages, and everything you set once stays on
   * Settings. One form, so the save is identical wherever it is shown.
   */
  section?: "programs" | "settings" | "messages";
  initialTab?: SettingsTabKey;
  automationRuns?: AutomationRunsState;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang] ?? copy.en;
  const showPrograms = section === "programs";
  const showSettings = section === "settings";
  const showMessages = section === "messages";
  const [settingsTab, setSettingsTab] = useState<SettingsTabKey>(initialTab);
  const [slugCopied, setSlugCopied] = useState(false);

  const isGeneral = showSettings && settingsTab === "general";
  const isBranches = showSettings && settingsTab === "branches";
  const isLinks = showSettings && settingsTab === "links";
  const isSecurity = showSettings && settingsTab === "security";

  function switchSettingsTab(next: SettingsTabKey) {
    setSettingsTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "general") url.searchParams.delete("tab");
      else url.searchParams.set("tab", next);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }

  // Shop fields
  const [name, setName] = useState(text(shop.name));
  const [slug, setSlug] = useState(text(shop.slug));
  const [brandColor, setBrandColor] = useState(text(shop.brand_color) || "#A8532A");
  const [logoUrl, setLogoUrl] = useState(text(shop.logo_url));
  const [rewardTarget, setRewardTarget] = useState(
    Number.isFinite(Number(shop.reward_target)) && Number(shop.reward_target) >= 2
      ? Number(shop.reward_target)
      : 8
  );
  const [rewardLabel, setRewardLabel] = useState(text(shop.reward_label));
  const [shopAddress, setShopAddress] = useState(text(shop.location_message));
  const [shopHours, setShopHours] = useState(text(shop.hours));
  const initialGrowth = parseShopGrowth(
    shop.card_messages,
    shop.loyalty_mode === "points" ? "points" : "stamps"
  );
  const initialUnit: "stamps" | "points" =
    shop.loyalty_mode === "points" ? "points" : "stamps";
  const initialAntiFraud = parseAntiFraud(shop.card_messages);
  const initialBirthday = parseBirthdayConfig(shop.card_messages, initialUnit);
  const initialBranches = parseShopBranches({
    card_messages: shop.card_messages,
    latitude: shop.latitude,
    longitude: shop.longitude,
    name: shop.name,
  });

  const [notificationLang, setNotificationLang] = useState<NotificationLang>(() =>
    parseNotificationLang(shop.card_messages)
  );
  const [businessCategory, setBusinessCategory] = useState<BusinessCategory>(() =>
    parseBusinessCategory(shop.card_messages)
  );
  const savedNearby = parseNearbyMessage(shop.card_messages);
  const [nearbyAlertText, setNearbyAlertText] = useState<string>(() =>
    savedNearby ||
    nearbyDefaultMessage({
      shopName: text(shop.name),
      rewardLabel: text(shop.reward_label),
      ready: false,
      lang: parseNotificationLang(shop.card_messages),
      category: parseBusinessCategory(shop.card_messages),
    })
  );
  const [nearbyCustomized, setNearbyCustomized] = useState<boolean>(() =>
    Boolean(savedNearby)
  );
  function defaultNearbyFor(l: NotificationLang, c: BusinessCategory): string {
    return nearbyDefaultMessage({
      shopName: name.trim() || shop.name,
      rewardLabel: rewardLabel.trim() || shop.reward_label,
      ready: false,
      lang: l,
      category: c,
    });
  }
  const currentDefaultNearby = defaultNearbyFor(notificationLang, businessCategory);
  const [antiFraudEnabled, setAntiFraudEnabled] = useState(initialAntiFraud.enabled);
  const [antiFraudMaxPerDay, setAntiFraudMaxPerDay] = useState(
    String(initialAntiFraud.maxPerDay)
  );
  const [antiFraudCooldown, setAntiFraudCooldown] = useState(
    String(initialAntiFraud.cooldownMinutes)
  );
  const [birthdayEnabled, setBirthdayEnabled] = useState(initialBirthday.enabled);
  const [birthdayBonus, setBirthdayBonus] = useState(String(initialBirthday.bonus));
  const [birthdayMessage, setBirthdayMessage] = useState(initialBirthday.message);
  const [bdayTestOpen, setBdayTestOpen] = useState(false);
  const [bdayTestQuery, setBdayTestQuery] = useState("");
  const [bdayTestBusy, setBdayTestBusy] = useState(false);
  const [bdayTestResult, setBdayTestResult] = useState<{
    kind: "ok" | "error" | "multiple";
    text?: string;
    options?: { id: string; name: string | null; phone_last4: string | null }[];
  } | null>(null);

  async function sendBirthdayTest(memberId?: string) {
    const query = bdayTestQuery.trim();
    if (!memberId && !query) {
      setBdayTestOpen(true);
      return;
    }
    setBdayTestBusy(true);
    setBdayTestResult(null);
    try {
      const res = await fetch("/api/owner/birthday/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: memberId ? undefined : query,
          member_id: memberId,
          message: birthdayMessage.trim(),
          bonus: birthdayBonus.trim() === "" ? 0 : Number(birthdayBonus),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        unreachable_reason?: string | null;
        member?: { name: string | null };
        message?: string;
        multiple?: { id: string; name: string | null; phone_last4: string | null }[];
      };
      if (data.multiple) {
        setBdayTestResult({ kind: "multiple", options: data.multiple });
        return;
      }
      if (data.ok) {
        setBdayTestResult({
          kind: "ok",
          text:
            lang === "ar"
              ? `اتبعتت لـ ${data.member?.name || ""} — "${data.message || ""}"`
              : `Sent to ${data.member?.name || ""} — "${data.message || ""}"`,
        });
        return;
      }
      const code = data.unreachable_reason || data.error || "failed";
      const text =
        code === "no_pass"
          ? lang === "ar"
            ? "لم تصل (1 — بدون كارت محفظة)."
            : "Unreachable: 1 (no wallet pass)."
          : code === "google_daily_cap"
            ? lang === "ar"
              ? "لم تصل (1 — وصل للحد اليومي لإشعارات Google Wallet)."
              : "Unreachable: 1 (Google Wallet daily limit reached)."
            : code === "not_found"
              ? t.comebackNotFound
              : code === "wallet_not_configured"
                ? t.comebackScope
                : code;
      setBdayTestResult({ kind: "error", text });
    } catch {
      setBdayTestResult({ kind: "error", text: "failed" });
    } finally {
      setBdayTestBusy(false);
    }
  }

  function formatAutoRun(iso: string | undefined): string {
    if (!iso) return lang === "ar" ? "لسه مشتغلش" : "Never";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return lang === "ar" ? "لسه مشتغلش" : "Never";
    return d.toLocaleString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  interface EditableBranch {
    id: string;
    name: string;
    latitude: string;
    longitude: string;
    radiusMeters: string;
    nearbyMessage: string;
    mapsInput: string;
  }

  const [branches, setBranches] = useState<EditableBranch[]>(() =>
    initialBranches.length > 0
      ? initialBranches.map((b) => ({
          id: b.id,
          name: b.name,
          latitude: String(b.latitude),
          longitude: String(b.longitude),
          radiusMeters: String(b.radiusMeters),
          nearbyMessage: b.nearbyMessage || "",
          mapsInput: "",
        }))
      : [
          {
            id: "main",
            name: text(shop.name) || "Main Branch",
            latitude: "",
            longitude: "",
            radiusMeters: "150",
            nearbyMessage: "",
            mapsInput: "",
          },
        ]
  );
  const [branchBusyIdx, setBranchBusyIdx] = useState<number | null>(null);

  const [googleReviewUrl, setGoogleReviewUrl] = useState(initialGrowth.googleReviewUrl);
  const [reviewShieldEnabled, setReviewShieldEnabled] = useState(
    () => parseReviewShield(shop.card_messages).enabled
  );
  const [shopPhone, setShopPhone] = useState(initialGrowth.shopPhone);
  const [instagramUrl, setInstagramUrl] = useState(initialGrowth.instagramUrl);
  const [menuUrl, setMenuUrl] = useState(initialGrowth.menuUrl);
  const [bioCopied, setBioCopied] = useState(false);
  const [referralEnabled, setReferralEnabled] = useState(initialGrowth.referralEnabled);
  const [referralBonus, setReferralBonus] = useState(String(initialGrowth.referralBonus));
  const [latitude, setLatitude] = useState(
    shop.latitude !== null && shop.latitude !== undefined && Number.isFinite(Number(shop.latitude))
      ? String(shop.latitude)
      : ""
  );
  const [longitude, setLongitude] = useState(
    shop.longitude !== null && shop.longitude !== undefined && Number.isFinite(Number(shop.longitude))
      ? String(shop.longitude)
      : ""
  );
  const [mapsInput, setMapsInput] = useState("");
  const [locBusy, setLocBusy] = useState(false);
  const [locStatus, setLocStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [comebackEnabled, setComebackEnabled] = useState(
    Boolean(shop.comeback_enabled)
  );
  const [comebackDays, setComebackDays] = useState(
    shop.comeback_days === null || shop.comeback_days === undefined
      ? "21"
      : String(shop.comeback_days)
  );
  const [comebackMessage, setComebackMessage] = useState(
    shop.comeback_message ? String(shop.comeback_message) : ""
  );
  const [comebackTestOpen, setComebackTestOpen] = useState(false);
  const [testQuery, setTestQuery] = useState("");
  const [testBusy, setTestBusy] = useState(false);
  const [testResult, setTestResult] = useState<{
    kind: "ok" | "error" | "multiple";
    text?: string;
    options?: { id: string; name: string | null; phone_last4: string | null }[];
  } | null>(null);
  // A press must visibly produce a new result, so every send is stamped with
  // its own time and id, then watched until Passlet settles.
  const testRun = useRef(0);
  const [delivery, setDelivery] = useState<{
    apple?: { status: string; deviceCount: number | null; error?: string | null } | null;
    google?: { status: string; error?: string | null } | null;
    status?: string | null;
  } | null>(null);

  async function sendTest(memberId?: string) {
    const query = testQuery.trim();
    if (!memberId && !query) return;
    testRun.current += 1;
    setTestBusy(true);
    setTestResult(null);
    setDelivery(null);
    try {
      const res = await fetch("/api/owner/comeback/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: memberId ? undefined : query,
          member_id: memberId,
          message: comebackMessage.trim(),
          days: comebackDays.trim() === "" ? 21 : Number(comebackDays),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        status?: number;
        member?: { name: string | null };
        message?: string;
        multiple?: { id: string; name: string | null; phone_last4: string | null }[];
        token_source?: string;
        token_tail?: string;
        wallet_message?: string | null;
        notification_id?: string | null;
        notification_status?: string | null;
        member_id?: string;
        apple?: { status: string; deviceCount: number | null; error?: string | null } | null;
        google?: { status: string; error?: string | null } | null;
      };
      if (data.multiple) {
        setTestResult({ kind: "multiple", options: data.multiple });
        return;
      }
      if (data.ok) {
        const at = new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
        const tail = data.notification_id ? `#${data.notification_id.slice(-4)}` : "";
        setTestResult({
          kind: "ok",
          text: `${t.comebackSent} ${at} ${tail} · ${data.member?.name || ""} — "${data.message || ""}"`,
        });
        setDelivery({
          apple: data.apple || null,
          google: data.google || null,
          status: data.notification_status || null,
        });
        // The send is done: the button goes back to normal while the watch
        // keeps running underneath.
        setTestBusy(false);
        const run = testRun.current;
        const nid = data.notification_id;
        const mid = data.member_id;
        if (nid && mid) {
          for (let attempt = 0; attempt < 10; attempt += 1) {
            await new Promise((resolve) => setTimeout(resolve, 4000));
            if (testRun.current !== run) return;
            try {
              const watch = await fetch(
                `/api/owner/comeback/test?notification_id=${encodeURIComponent(
                  nid
                )}&member_id=${encodeURIComponent(mid)}`
              );
              const watched = (await watch.json()) as {
                notification?: {
                  status?: string;
                  apple?: { status: string; deviceCount: number | null; error?: string | null } | null;
                  google?: { status: string; error?: string | null } | null;
                } | null;
              };
              const n = watched.notification;
              if (!n) continue;
              setDelivery({
                apple: n.apple || null,
                google: n.google || null,
                status: n.status || null,
              });
              if (
                n.apple &&
                n.apple.status !== "PENDING" &&
                (!n.google || n.google.status !== "PENDING")
              ) {
                break;
              }
            } catch {
              // keep watching
            }
          }
        }
        return;
      }
      const code = data.error || "";
      const detail = [
        data.status ? `HTTP ${data.status}` : null,
        code || null,
        data.wallet_message || null,
      ]
        .filter(Boolean)
        .join(" · ");
      const text =
        code === "no_pass"
          ? lang === "ar"
            ? `${t.comebackNoPass} (لم تصل: 1 — بدون كارت محفظة)`
            : `${t.comebackNoPass} (Unreachable: 1 — no wallet pass)`
          : code === "google_daily_cap"
            ? lang === "ar"
              ? "لم تصل: 1 — وصل للحد اليومي لإشعارات Google Wallet"
              : "Unreachable: 1 — Google Wallet daily limit reached"
            : code === "not_found"
              ? t.comebackNotFound
              : data.status === 403
                ? `${t.comebackScope} [${detail}]`
                : `${code || "failed"}${data.status ? ` (${data.status})` : ""}${detail ? ` [${detail}]` : ""}`;
      setTestResult({ kind: "error", text });
    } catch {
      setTestResult({ kind: "error", text: "failed" });
    } finally {
      setTestBusy(false);
    }
  }
  // Two shapes only. A shop that was ever stored as "both" opens on stamps, and
  // keeps serving whichever card each member already joined.
  const [mode, setMode] = useState<"stamps" | "points">(() =>
    text(shop.loyalty_mode).trim().toLowerCase() === "points" ? "points" : "stamps"
  );
  // What the shop is stored as right now, so a switch can be recognised.
  const savedMode: "stamps" | "points" =
    text(shop.loyalty_mode).trim().toLowerCase() === "points" ? "points" : "stamps";
  const [egpPerPoint, setEgpPerPoint] = useState(
    shop.egp_per_point === null || shop.egp_per_point === undefined
      ? "10"
      : String(shop.egp_per_point)
  );
  const [pointsTarget, setPointsTarget] = useState(
    shop.points_target === null || shop.points_target === undefined
      ? "500"
      : String(shop.points_target)
  );
  // One shape for the whole shop, chosen once and used everywhere a stamp
  // circle is drawn.
  const [stampShape, setStampShape] = useState(() =>
    isRewardIcon(shop.stamp_shape) ? String(shop.stamp_shape) : DEFAULT_REWARD_ICON
  );
  const [tiers, setTiers] = useState<{ at: string; label: string }[]>(() => {
    // Whatever is stored - objects, [stamps, label] pairs, strings, nulls -
    // becomes three editable rows. A shape we cannot read becomes an empty row.
    const raw: unknown = shop.reward_tiers;
    const list = Array.isArray(raw) ? raw : [];
    const rows: { at: string; label: string }[] = [];
    for (const item of list) {
      if (rows.length >= 3) break;
      if (Array.isArray(item)) {
        const at = Number(item[0]);
        const label = text(item[1]);
        if (Number.isFinite(at) && at > 0 && label) {
          rows.push({ at: String(at), label });
        }
        continue;
      }
      if (item && typeof item === "object") {
        const record = item as { at?: unknown; label?: unknown; stamps?: unknown; reward?: unknown };
        const at = Number(record.at ?? record.stamps);
        const label = text(record.label ?? record.reward);
        if (Number.isFinite(at) && at > 0 && label) {
          rows.push({ at: String(at), label });
        }
      }
    }
    while (rows.length < 3) rows.push({ at: "", label: "" });
    return rows;
  });
  const [migrationPending, setMigrationPending] = useState(false);
  const [missingColumns, setMissingColumns] = useState<string[]>([]);
  const [staffPin, setStaffPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [shopMsg, setShopMsg] = useState<{
    ok: boolean;
    text?: string;
    kind?: "saved";
  } | null>(null);
  // The shop link is the one field this form can refuse on, and it sits at the
  // top while the save button is at the bottom.
  const slugRef = useRef<HTMLInputElement | null>(null);

  // Account fields
  const [email, setEmail] = useState(ownerEmail);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMsg, setEmailMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Delete shop
  const [confirmName, setConfirmName] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  function parseCoordsLocal(
    raw: string
  ): { latitude: number; longitude: number } | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const bare = trimmed.match(/^(-?\d{1,3}(?:\.\d+)?)\s*[,،\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
    if (bare) {
      const lat = Number(bare[1]);
      const lng = Number(bare[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 && !(lat === 0 && lng === 0)) {
        return { latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) };
      }
    }
    const patterns = [
      /!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/,
      /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/,
      /[?&](?:q|ll|center|query)=(-?\d{1,3}\.\d+)(?:%2C|,)\s*(-?\d{1,3}\.\d+)/i,
      /\/search\/(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)/i,
    ];
    for (const re of patterns) {
      const m = trimmed.match(re);
      if (m) {
        const lat = Number(m[1]);
        const lng = Number(m[2]);
        if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 && !(lat === 0 && lng === 0)) {
          return { latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) };
        }
      }
    }
    return null;
  }

  function updateBranch(idx: number, patch: Partial<EditableBranch>) {
    setBranches((prev) =>
      prev.map((b, i) => (i === idx ? { ...b, ...patch } : b))
    );
  }

  function handleUseBranchLocation(idx: number) {
    setLocStatus(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocStatus({
        ok: false,
        text:
          lang === "ar"
            ? "المتصفح مش بيدعم تحديد الموقع تلقائي — الصق رابط Google Maps تحت."
            : "Location isn't supported here — paste a Google Maps link below.",
      });
      return;
    }
    setBranchBusyIdx(idx);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        updateBranch(idx, { latitude: String(lat), longitude: String(lng) });
        if (idx === 0) {
          setLatitude(String(lat));
          setLongitude(String(lng));
        }
        setLocStatus({
          ok: true,
          text:
            lang === "ar"
              ? "تم التقاط موقع الفرع — اضغط «احفظ الإعدادات» تحت لتفعيله."
              : "Branch location captured — press Save settings below to activate it.",
        });
        setBranchBusyIdx(null);
      },
      () => {
        setLocStatus({
          ok: false,
          text:
            lang === "ar"
              ? "مقدرناش نوصل للموقع — اسمح بالصلاحية أو الصق رابط Google Maps."
              : "Could not access location — allow permission or paste a Google Maps link.",
        });
        setBranchBusyIdx(null);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 }
    );
  }

  async function handleExtractBranchMapsLink(idx: number) {
    setLocStatus(null);
    const raw = (branches[idx]?.mapsInput || "").trim();
    if (!raw) return;

    const direct = parseCoordsLocal(raw);
    if (direct) {
      updateBranch(idx, {
        latitude: String(direct.latitude),
        longitude: String(direct.longitude),
      });
      if (idx === 0) {
        setLatitude(String(direct.latitude));
        setLongitude(String(direct.longitude));
      }
      setLocStatus({
        ok: true,
        text:
          lang === "ar"
            ? "تم استخراج الإحداثيات — اضغط «احفظ الإعدادات» تحت لتفعيله."
            : "Coordinates extracted — press Save settings below to activate it.",
      });
      return;
    }

    if (/^https:\/\/(?:maps\.app\.goo\.gl|goo\.gl|(?:www\.|maps\.)?google\.com)\//i.test(raw)) {
      setBranchBusyIdx(idx);
      try {
        const res = await fetch("/api/owner/resolve-maps-link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: raw }),
        });
        const data = (await res.json()) as {
          latitude?: number;
          longitude?: number;
        };
        if (
          res.ok &&
          typeof data.latitude === "number" &&
          typeof data.longitude === "number"
        ) {
          updateBranch(idx, {
            latitude: String(data.latitude),
            longitude: String(data.longitude),
          });
          if (idx === 0) {
            setLatitude(String(data.latitude));
            setLongitude(String(data.longitude));
          }
          setLocStatus({
            ok: true,
            text:
              lang === "ar"
                ? "تم استخراج موقع الفرع من الرابط — اضغط «احفظ الإعدادات» تحت لتفعيله."
                : "Branch location extracted — press Save settings below to activate it.",
          });
        } else {
          setLocStatus({
            ok: false,
            text:
              lang === "ar"
                ? "مقدرناش نطلع الإحداثيات من الرابط ده — جرّب نسخ رابط المشاركة أو الإحداثيات."
                : "Could not read coordinates from this link — try copying the share link or coordinates.",
          });
        }
      } catch {
        setLocStatus({
          ok: false,
          text:
            lang === "ar"
              ? "حصل خطأ في قراءة الرابط، جرّب تاني."
              : "Failed to resolve the link — please try again.",
        });
      } finally {
        setBranchBusyIdx(null);
      }
      return;
    }

    setLocStatus({
      ok: false,
      text:
        lang === "ar"
          ? "الصق رابط Google Maps صحيح أو إحداثيات بالشكل: 30.2931, 31.7418"
          : "Paste a valid Google Maps link or coordinates like: 30.2931, 31.7418",
    });
  }

  function handleUseMyLocation() {
    setLocStatus(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocStatus({
        ok: false,
        text:
          lang === "ar"
            ? "المتصفح مش بيدعم تحديد الموقع تلقائي — الصق رابط Google Maps تحت."
            : "Location isn't supported here — paste a Google Maps link below.",
      });
      return;
    }
    setLocBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatitude(String(lat));
        setLongitude(String(lng));
        setLocStatus({
          ok: true,
          text:
            lang === "ar"
              ? "تم التقاط موقعك الحالي — اضغط «احفظ الإعدادات» تحت لتفعيله."
              : "Location captured — press Save settings below to activate it.",
        });
        setLocBusy(false);
      },
      () => {
        setLocStatus({
          ok: false,
          text:
            lang === "ar"
              ? "مقدرناش نوصل للموقع — اسمح بالصلاحية أو الصق رابط Google Maps."
              : "Could not access location — allow permission or paste a Google Maps link.",
        });
        setLocBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 }
    );
  }

  async function handleExtractMapsLink() {
    setLocStatus(null);
    const raw = mapsInput.trim();
    if (!raw) return;

    const direct = parseCoordsLocal(raw);
    if (direct) {
      setLatitude(String(direct.latitude));
      setLongitude(String(direct.longitude));
      setLocStatus({
        ok: true,
        text:
          lang === "ar"
            ? "تم استخراج الإحداثيات — اضغط «احفظ الإعدادات» تحت لتفعيله."
            : "Coordinates extracted — press Save settings below to activate it.",
      });
      return;
    }

    if (/^https:\/\/(?:maps\.app\.goo\.gl|goo\.gl|(?:www\.|maps\.)?google\.com)\//i.test(raw)) {
      setLocBusy(true);
      try {
        const res = await fetch("/api/owner/resolve-maps-link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: raw }),
        });
        const data = (await res.json()) as {
          latitude?: number;
          longitude?: number;
        };
        if (
          res.ok &&
          typeof data.latitude === "number" &&
          typeof data.longitude === "number"
        ) {
          setLatitude(String(data.latitude));
          setLongitude(String(data.longitude));
          setLocStatus({
            ok: true,
            text:
              lang === "ar"
                ? "تم استخراج موقع المحل من الرابط — اضغط «احفظ الإعدادات» تحت لتفعيله."
                : "Shop location extracted from link — press Save settings below to activate it.",
          });
        } else {
          setLocStatus({
            ok: false,
            text:
              lang === "ar"
                ? "مقدرناش نطلع الإحداثيات من الرابط ده — جرّب نسخ رابط المشاركة أو الإحداثيات."
                : "Could not read coordinates from this link — try copying the share link or coordinates.",
          });
        }
      } catch {
        setLocStatus({
          ok: false,
          text:
            lang === "ar"
              ? "حصل خطأ في قراءة الرابط، جرّب تاني."
              : "Failed to resolve the link — please try again.",
        });
      } finally {
        setLocBusy(false);
      }
      return;
    }

    setLocStatus({
      ok: false,
      text:
        lang === "ar"
          ? "الصق رابط Google Maps صحيح أو إحداثيات بالشكل: 30.2931, 31.7418"
          : "Paste a valid Google Maps link or coordinates like: 30.2931, 31.7418",
    });
  }

  async function handleSaveShop(e: React.FormEvent, confirmed = false) {
    e.preventDefault();
    setShopMsg(null);
    const cleanName = name.trim();
    // The shop code is typed by hand: fix what can be fixed instead of
    // refusing the whole save over one stray space or capital.
    const cleanSlug = slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    if (cleanSlug !== slug) setSlug(cleanSlug);

    if (showPrograms && cleanName.length < 2) {
      setShopMsg({ ok: false, text: t.errName });
      return;
    }
    if (showSettings && !/^[a-z0-9-]{3,40}$/.test(cleanSlug)) {
      setShopMsg({ ok: false, text: t.errSlugFormat });
      revealField(slugRef.current);
      return;
    }
    // The one field with no check of its own: emptying it used to come back as
    // a generic "check your data" with nothing said about this field.
    if (showPrograms && rewardLabel.trim().length < 2) {
      setShopMsg({ ok: false, text: t.errRewardLabel });
      return;
    }

    // Nothing on /app/settings or /app/messages owns the card design, so each
    // section only sends the fields it renders and never silently reverts the
    // card from stale loaded state.

    // A row with a count and no text is still the owner's intent: keep it and
    // let the card show the reward name on that rung.
    const cleanTiers = tiers
      .map((tier) => ({ at: Number(tier.at), label: tier.label.trim() }))
      .filter((tier) => Number.isFinite(tier.at) && tier.at > 0)
      .sort((a, b) => a.at - b.at);

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        id: shop.id,
        ...(showPrograms
          ? {
              name: cleanName,
              brand_color: brandColor,
              logo_url: logoUrl.trim(),
              reward_target: rewardTarget,
              reward_label: rewardLabel.trim(),
              reward_tiers: cleanTiers,
              stamp_shape: isRewardIcon(stampShape) ? stampShape : DEFAULT_REWARD_ICON,
              loyalty_mode: mode,
              egp_per_point:
                egpPerPoint.trim() === "" ? 10 : Number(egpPerPoint),
              points_target:
                pointsTarget.trim() === "" ? 500 : Number(pointsTarget),
            }
          : {}),
        ...(showMessages
          ? {
              comeback_enabled: comebackEnabled,
              comeback_days: comebackDays.trim() === "" ? 21 : Number(comebackDays),
              comeback_message: comebackMessage.trim(),
              birthday: {
                enabled: birthdayEnabled,
                bonus: Math.max(
                  0,
                  Math.min(
                    mode === "points" ? 500 : 10,
                    Math.round(Number(birthdayBonus) || 0)
                  )
                ),
                message: birthdayMessage.trim(),
              },
            }
          : {}),
        ...(showSettings
          ? {
              slug: cleanSlug,
              location_message: shopAddress.trim(),
              hours: shopHours.trim(),
              ...(staffPin.trim() ? { staff_pin: staffPin.trim() } : {}),
              notificationLang,
              businessCategory,
              nearbyMessage:
                nearbyAlertText.trim() === currentDefaultNearby.trim()
                  ? ""
                  : nearbyAlertText.trim(),
              antiFraud: {
                enabled: antiFraudEnabled,
                maxPerDay: Math.max(
                  0,
                  Math.min(20, Math.round(Number(antiFraudMaxPerDay) || 0))
                ),
                cooldownMinutes: Math.max(
                  0,
                  Math.min(1440, Math.round(Number(antiFraudCooldown) || 0))
                ),
              },
              branches: branches
                .filter(
                  (b) =>
                    b.latitude.trim() !== "" &&
                    b.longitude.trim() !== "" &&
                    Number.isFinite(Number(b.latitude)) &&
                    Number.isFinite(Number(b.longitude)) &&
                    !(Number(b.latitude) === 0 && Number(b.longitude) === 0)
                )
                .slice(0, 10)
                .map((b, i) => ({
                  id: b.id || `b_${i + 1}`,
                  name: b.name.trim() || `Branch ${i + 1}`,
                  latitude: Number(b.latitude),
                  longitude: Number(b.longitude),
                  radiusMeters: Math.max(
                    50,
                    Math.min(1000, Math.round(Number(b.radiusMeters) || 150))
                  ),
                  nearbyMessage: b.nearbyMessage.trim(),
                })),
              latitude:
                branches[0]?.latitude.trim() && Number.isFinite(Number(branches[0].latitude))
                  ? Number(branches[0].latitude)
                  : null,
              longitude:
                branches[0]?.longitude.trim() && Number.isFinite(Number(branches[0].longitude))
                  ? Number(branches[0].longitude)
                  : null,
              reviewShield: {
                enabled: reviewShieldEnabled,
              },
              growth: {
                googleReviewUrl: googleReviewUrl.trim(),
                shopPhone: shopPhone.trim(),
                instagramUrl: instagramUrl.trim(),
                menuUrl: menuUrl.trim(),
                referralEnabled,
                referralBonus:
                  Math.max(
                    1,
                    Math.min(
                      mode === "points" ? 500 : 5,
                      Math.round(Number(referralBonus) || 1)
                    )
                  ),
              },
            }
          : {}),
      };
      const res = await fetch("/api/owner/shop", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        code?: string;
        error?: string;
        migration_pending?: boolean;
        missing_columns?: string[];
      };
      if (!res.ok) {
        setShopMsg({
          ok: false,
          text: res.status === 401
            ? t.sessionExpired
            : data.code === "slug_taken"
            ? t.slugTaken
            : data.error || t.saveError,
        });
        return;
      }
      setStaffPin("");
      setMigrationPending(Boolean(data.migration_pending));
      setMissingColumns(Array.isArray(data.missing_columns) ? data.missing_columns : []);
      setShopMsg({
        ok: true,
        kind: "saved",
      });
      router.refresh();
    } catch {
      setShopMsg({ ok: false, text: t.saveError });
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateEmail(e: React.FormEvent) {
    e.preventDefault();
    setEmailMsg(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailMsg({ ok: false, text: t.errEmail });
      return;
    }
    setEmailBusy(true);
    try {
      const supabase = await browserClient();
      const { error } = await supabase.auth.updateUser({ email: cleanEmail });
      if (error) {
        setEmailMsg({ ok: false, text: mapAuthError(error.message, lang) });
        return;
      }
      setEmailMsg({ ok: true, text: t.emailUpdated });
    } catch {
      setEmailMsg({ ok: false, text: mapAuthError("network", lang) });
    } finally {
      setEmailBusy(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword.length < 8) {
      setPwMsg({ ok: false, text: t.errPasswordLen });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ ok: false, text: t.errPasswordMatch });
      return;
    }
    setPwBusy(true);
    try {
      const supabase = await browserClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setPwMsg({ ok: false, text: mapAuthError(error.message, lang) });
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setPwMsg({ ok: true, text: t.passwordUpdated });
    } catch {
      setPwMsg({ ok: false, text: mapAuthError("network", lang) });
    } finally {
      setPwBusy(false);
    }
  }

  async function handleDeleteShop(e: React.FormEvent) {
    e.preventDefault();
    setDeleteErr(null);
    if (confirmName.trim() !== name.trim()) {
      setDeleteErr(t.deleteErr);
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch("/api/owner/shop", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: shop.id,
          confirmName: confirmName.trim(),
        }),
      });
      if (!res.ok) {
        setDeleteErr(t.deleteErr);
        return;
      }
      router.push("/onboarding");
      router.refresh();
    } catch {
      setDeleteErr(t.deleteErr);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5 pb-6">
      {showSettings && (
        <ShopSettingsTabs active={settingsTab} onSelect={switchSettingsTab} />
      )}
      <div className="min-w-0">
      {/* Shop Details */}
      <form
        id="shop-settings-form"
        onSubmit={handleSaveShop}
        noValidate
        className="min-w-0 bg-white rounded-[22px] p-6 border border-[#EAE4DC] space-y-4 overflow-hidden"
      >
        {!showMessages && (
          <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
            {showPrograms
              ? t.programsHeading
              : isBranches
                ? lang === "ar"
                  ? "الفروع ومواقع الخريطة"
                  : "Branches & map locations"
                : isLinks
                  ? lang === "ar"
                    ? "الروابط و Bio Link و QR"
                    : "Links, Bio Link & QR"
                  : isSecurity
                    ? lang === "ar"
                      ? "الأمان وحماية الكاشير"
                      : "Security & anti-fraud"
                    : t.shopSection}
          </h2>
        )}


        {/* A column this database does not have yet is dropped from the save, and
          that must never read as "saved successfully": the warning belongs to
          every section, not to the card page alone. */}
      {migrationPending && (
        <p className="text-[12px] font-medium text-amber-700" role="status">
          {t.migrationPending}{" "}
          <code className="font-mono text-[11px]" dir="ltr">
            {missingColumns.filter((c) => c !== "unknown").join(", ") || "—"}
          </code>
        </p>
      )}

      {isGeneral && (<>

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.shopSlug}
          </label>
          <div className="flex items-center gap-2">
            <input
              ref={slugRef}
              type="text"
              dir="ltr"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              className="flex-1 min-w-0 h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] font-mono text-[14px]"
            />
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(slug);
                setSlugCopied(true);
                setTimeout(() => setSlugCopied(false), 1800);
              }}
              className="shrink-0 h-[50px] px-4 rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC] text-[13px] font-semibold text-[#1C1917] cursor-pointer hover:bg-[#EFEAE2]"
            >
              {slugCopied
                ? lang === "ar"
                  ? "اتنسخ ✓"
                  : "Copied ✓"
                : lang === "ar"
                  ? "نسخ الكود"
                  : "Copy"}
            </button>
          </div>
          <p className="mt-1 text-[12px] text-[#57534E]">{t.shopSlugHint}</p>
        </div>

        </>)}
        {isGeneral && (<>
        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.shopAddress}
          </label>
          <input
            type="text"
            value={shopAddress}
            onChange={(e) => setShopAddress(e.target.value)}
            className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4]"
          />
          <p className="mt-1 text-[12px] text-[#57534E]">{t.shopAddressHint}</p>
        </div>

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.shopHours}
          </label>
          <input
            type="text"
            value={shopHours}
            onChange={(e) => setShopHours(e.target.value)}
            placeholder="Sat–Thu 9:00–23:00"
            className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4]"
          />
          <p className="mt-1 text-[12px] text-[#57534E]">{t.shopHoursHint}</p>
        </div>

        {/* Notification Language (Apple & Google Wallet automatic alerts) */}
        <div className="pt-3 border-t border-[#EAE4DC]">
          <div className="rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] p-4 space-y-2.5">
            <div className="space-y-0.5">
              <h3 className="font-display text-[16px] font-bold text-[#1C1917]">
                {lang === "ar"
                  ? "لغة إشعارات Apple & Google Wallet"
                  : "Wallet notification language"}
              </h3>
              <p className="text-[12.5px] text-[#57534E]">
                {lang === "ar"
                  ? "اللغة المستخدمة في إشعارات الختم والمكافأة واللوكيشن وعيد الميلاد."
                  : "Language for automatic stamp, reward, nearby, and birthday Wallet alerts."}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(
                [
                  {
                    value: "ar" as const,
                    title: "مصري هزار بإيموجي 🇪🇬🎉",
                    sub: lang === "ar" ? "موصى به للسوق المصري" : "Playful Egyptian Arabic",
                  },
                  {
                    value: "en" as const,
                    title: "English 🇬🇧",
                    sub: lang === "ar" ? "إنجليزي بسيط وواضح" : "Clean English alerts",
                  },
                ]
              ).map((opt) => {
                const active = notificationLang === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setNotificationLang(opt.value);
                      if (!nearbyCustomized || !nearbyAlertText.trim()) {
                        setNearbyAlertText(defaultNearbyFor(opt.value, businessCategory));
                      }
                    }}
                    className={`text-start rounded-[12px] border px-3.5 py-2.5 transition-colors cursor-pointer ${
                      active
                        ? "border-[#A8532A] bg-white shadow-[inset_0_0_0_1px_#A8532A]"
                        : "border-[#EAE4DC] bg-white/70 hover:bg-white"
                    }`}
                  >
                    <span className="block text-[13.5px] font-semibold text-[#1C1917]">
                      {opt.title}
                    </span>
                    <span className="block text-[11.5px] text-[#57534E]">
                      {opt.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 space-y-2 border-t border-[#EAE4DC]/80">
              <div className="space-y-0.5">
                <p className="text-[13.5px] font-bold text-[#1C1917]">
                  {lang === "ar" ? "نوع نشاط المحل" : "Business category"}
                </p>
                <p className="text-[12px] text-[#57534E]">
                  {lang === "ar"
                    ? "عشان إشعارات اللوكيشن و«وحشتنا» وعيد الميلاد تطلع مناسبة لشغلك (مش رسالة قهوة لحلاق أو مغسلة عربيات!)."
                    : "Tailors automatic nearby, comeback, and birthday Wallet messages to match your business."}
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {BUSINESS_CATEGORIES.map((cat) => {
                  const active = businessCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setBusinessCategory(cat.id);
                        if (!nearbyCustomized || !nearbyAlertText.trim()) {
                          setNearbyAlertText(defaultNearbyFor(notificationLang, cat.id));
                        }
                      }}
                      className={`text-start rounded-[12px] border px-3 py-2.5 transition-colors cursor-pointer ${
                        active
                          ? "border-[#A8532A] bg-white shadow-[inset_0_0_0_1px_#A8532A]"
                          : "border-[#EAE4DC] bg-white/70 hover:bg-white"
                      }`}
                    >
                      <span className="block text-[18px] leading-none mb-1" aria-hidden="true">
                        {cat.icon}
                      </span>
                      <span className="block text-[12.5px] font-semibold text-[#1C1917] leading-snug">
                        {lang === "ar" ? cat.labelAr : cat.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="rounded-[12px] bg-white border border-[#EAE4DC] px-3.5 py-2.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="settings-nearby-alert-text"
                    className="text-[11.5px] font-semibold text-[#57534E]"
                  >
                    {lang === "ar" ? "رسالة إشعار القرب" : "Nearby alert message"}
                  </label>
                  {nearbyAlertText.trim() !== currentDefaultNearby.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setNearbyAlertText(currentDefaultNearby);
                        setNearbyCustomized(false);
                      }}
                      className="text-[11.5px] font-semibold text-[#A8532A] hover:underline cursor-pointer"
                    >
                      {lang === "ar" ? "رجّع الرسالة الافتراضية" : "Reset to default"}
                    </button>
                  )}
                </div>
                <textarea
                  id="settings-nearby-alert-text"
                  rows={2}
                  maxLength={140}
                  dir="auto"
                  value={nearbyAlertText}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNearbyAlertText(val);
                    setNearbyCustomized(
                      val.trim() !== "" && val.trim() !== currentDefaultNearby.trim()
                    );
                  }}
                  className="w-full min-w-0 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] px-3 py-2 text-[13px] font-medium text-[#1C1917] leading-snug resize-y focus:outline-none focus:border-[#A8532A]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E]">
                  <span>
                    {lang === "ar"
                      ? "مكتوبة جاهزة حسب نشاط محلك — عدّلها زي ما تحب واحفظ."
                      : "Pre-filled for your business — edit it as you like and save."}
                  </span>
                  <span className="tabular-nums shrink-0">{nearbyAlertText.length}/140</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        </>)}
        {isBranches && (<>
        {/* Multi-Branch Locations & Nearby Wallet Alerts (up to 10 branches) */}
        <div className="space-y-3">
          <div className="rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <h3 className="font-display text-[16px] font-bold text-[#1C1917]">
                  {lang === "ar"
                    ? "فروع المحل ومواقع الخريطة (إشعار القرب)"
                    : "Branches & locations (Nearby Wallet alert)"}
                </h3>
                <p className="text-[12.5px] text-[#57534E]">
                  {lang === "ar"
                    ? "أضف فرع أو لحد 10 فروع على نفس الكارت. لما عميل معاه الكارت يعدّي قريب من أي فرع، الكارت هيظهرله تلقائي على شاشة القفل."
                    : "Add up to 10 branches on the same pass. When a customer walks near any branch, your card pops up on their lock screen."}
                </p>
              </div>
              {branches.length < 10 && (
                <button
                  type="button"
                  onClick={() =>
                    setBranches((prev) => [
                      ...prev,
                      {
                        id: `b_${Date.now().toString(36)}`,
                        name:
                          lang === "ar"
                            ? `فرع ${prev.length + 1}`
                            : `Branch ${prev.length + 1}`,
                        latitude: "",
                        longitude: "",
                        radiusMeters: "150",
                        nearbyMessage: "",
                        mapsInput: "",
                      },
                    ])
                  }
                  className="shrink-0 min-h-[40px] px-3.5 rounded-[10px] border border-[#A8532A] bg-white text-[#A8532A] text-[12.5px] font-semibold hover:bg-[#FBF8F4] cursor-pointer"
                >
                  {lang === "ar" ? "+ إضافة فرع جديد" : "+ Add branch"}
                </button>
              )}
            </div>

            {locStatus && (
              <p
                className={`text-[12.5px] font-medium ${
                  locStatus.ok ? "text-emerald-700" : "text-[#C0362C]"
                }`}
                role="status"
              >
                {locStatus.text}
              </p>
            )}

            <div className="space-y-3">
              {branches.map((branch, idx) => {
                const hasCoords =
                  branch.latitude.trim() !== "" &&
                  branch.longitude.trim() !== "" &&
                  Number.isFinite(Number(branch.latitude)) &&
                  Number.isFinite(Number(branch.longitude));
                const busyHere = branchBusyIdx === idx;
                return (
                  <div
                    key={branch.id}
                    className="rounded-[14px] border border-[#EAE4DC] bg-white p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        maxLength={60}
                        value={branch.name}
                        onChange={(e) => updateBranch(idx, { name: e.target.value })}
                        placeholder={
                          lang === "ar" ? `اسم الفرع ${idx + 1}` : `Branch ${idx + 1} name`
                        }
                        className="flex-1 h-[40px] px-3 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13.5px] font-semibold text-[#1C1917]"
                      />
                      {branches.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setBranches((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="shrink-0 min-h-[40px] px-3 rounded-[10px] text-[12px] font-semibold text-[#C0362C] hover:bg-red-50 cursor-pointer"
                        >
                          {lang === "ar" ? "حذف" : "Remove"}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleUseBranchLocation(idx)}
                        disabled={busyHere}
                        className="min-h-[40px] px-3.5 rounded-[10px] bg-[#1C1917] hover:bg-[#332E2B] text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-60 transition-colors"
                      >
                        {busyHere
                          ? lang === "ar"
                            ? "جاري التحديد..."
                            : "Locating..."
                          : lang === "ar"
                            ? "📍 موقعي الحالي"
                            : "📍 Use current location"}
                      </button>
                      {hasCoords && (
                        <>
                          <a
                            href={`https://www.google.com/maps?q=${encodeURIComponent(
                              `${branch.latitude.trim()},${branch.longitude.trim()}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center min-h-[40px] px-3 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[12px] font-semibold text-[#1F7A4D] hover:bg-[#F4EFE8]"
                          >
                            {lang === "ar" ? "✓ تأكد على الخريطة" : "✓ Verify on Maps"}
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              updateBranch(idx, {
                                latitude: "",
                                longitude: "",
                                mapsInput: "",
                              })
                            }
                            className="min-h-[40px] px-2.5 rounded-[10px] text-[12px] font-semibold text-[#C0362C] hover:bg-red-50 cursor-pointer"
                          >
                            {lang === "ar" ? "مسح" : "Clear"}
                          </button>
                        </>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={branch.mapsInput}
                        onChange={(e) =>
                          updateBranch(idx, { mapsInput: e.target.value })
                        }
                        placeholder="https://maps.app.goo.gl/...  or  30.2931, 31.7418"
                        className="flex-1 h-[42px] px-3 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleExtractBranchMapsLink(idx)}
                        disabled={busyHere || !branch.mapsInput.trim()}
                        className="shrink-0 min-h-[42px] px-3.5 rounded-[10px] border border-[#EAE4DC] bg-white hover:bg-[#F4EFE8] text-[12.5px] font-semibold text-[#1C1917] cursor-pointer disabled:opacity-50"
                      >
                        {lang === "ar" ? "استخراج" : "Extract"}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="text-[12.5px] font-medium text-[#57534E] shrink-0">
                        {lang === "ar" ? "نطاق إشعار القرب:" : "Nearby alert radius:"}
                      </label>
                      <select
                        value={branch.radiusMeters}
                        onChange={(e) =>
                          updateBranch(idx, { radiusMeters: e.target.value })
                        }
                        className="w-full sm:w-[200px] h-[40px] px-3 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[12.5px]"
                      >
                        <option value="100">{lang === "ar" ? "100 متر" : "100 m"}</option>
                        <option value="150">{lang === "ar" ? "150 متر (موصى به)" : "150 m (Rec)"}</option>
                        <option value="250">{lang === "ar" ? "250 متر" : "250 m"}</option>
                        <option value="500">{lang === "ar" ? "500 متر" : "500 m"}</option>
                        <option value="1000">{lang === "ar" ? "1000 متر (1 كم)" : "1000 m"}</option>
                      </select>
                    </div>

                    <input
                      type="text"
                      maxLength={140}
                      value={branch.nearbyMessage}
                      onChange={(e) =>
                        updateBranch(idx, { nearbyMessage: e.target.value })
                      }
                      placeholder={
                        lang === "ar"
                          ? "رسالة القرب للفرع (اختياري — لو فاضية هنستخدم الرسالة الأساسية من تبويب المحل)"
                          : "Nearby message for this branch (optional — blank uses your shop message)"
                      }
                      className="w-full h-[40px] px-3 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[12.5px]"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        </>)}
        {isSecurity && (<>
        {/* Anti-Fraud Protection */}
        <div className="space-y-3">
          <div className="rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] p-4 space-y-3">
            <div className="space-y-0.5">
              <h3 className="font-display text-[16px] font-bold text-[#1C1917]">
                {lang === "ar"
                  ? "حماية ضد تلاعب الكاشير (Anti-Fraud 🛡️)"
                  : "Anti-Fraud Cashier Protection 🛡️"}
              </h3>
              <p className="text-[12.5px] text-[#57534E]">
                {lang === "ar"
                  ? "قفل أمان يمنع الكاشير يدي نفس العميل أختام متكررة بالغلط أو التلاعب."
                  : "Prevents duplicate or abusive repeated stamping on the same customer."}
              </p>
            </div>
            <label className="flex min-h-[44px] items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={antiFraudEnabled}
                onChange={(e) => setAntiFraudEnabled(e.target.checked)}
                className="w-[18px] h-[18px] accent-[#A8532A] shrink-0"
              />
              <span className="text-[14px] font-semibold text-[#1C1917]">
                {lang === "ar"
                  ? "تفعيل الحماية التلقائية ضد تكرار الأختام"
                  : "Enable automatic repeat-stamp protection"}
              </span>
            </label>
            {antiFraudEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12.5px] font-medium text-[#1C1917] mb-1">
                    {lang === "ar"
                      ? "الحد الأقصى للعميل في اليوم"
                      : "Max earns per customer / day"}
                  </label>
                  <select
                    value={antiFraudMaxPerDay}
                    onChange={(e) => setAntiFraudMaxPerDay(e.target.value)}
                    className="w-full h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-white text-[13.5px]"
                  >
                    <option value="0">{lang === "ar" ? "بدون حد يومي" : "Unlimited"}</option>
                    <option value="1">{lang === "ar" ? "مرة واحدة في اليوم" : "1 per day"}</option>
                    <option value="2">{lang === "ar" ? "مرتين في اليوم (موصى به)" : "2 per day (Rec)"}</option>
                    <option value="3">{lang === "ar" ? "3 مرات في اليوم" : "3 per day"}</option>
                    <option value="5">{lang === "ar" ? "5 مرات في اليوم" : "5 per day"}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12.5px] font-medium text-[#1C1917] mb-1">
                    {lang === "ar"
                      ? "أقل وقت بين ختمين لنفس العميل"
                      : "Cooldown between earns"}
                  </label>
                  <select
                    value={antiFraudCooldown}
                    onChange={(e) => setAntiFraudCooldown(e.target.value)}
                    className="w-full h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-white text-[13.5px]"
                  >
                    <option value="0">{lang === "ar" ? "بدون انتظار" : "None"}</option>
                    <option value="15">{lang === "ar" ? "15 دقيقة" : "15 minutes"}</option>
                    <option value="30">{lang === "ar" ? "30 دقيقة" : "30 minutes"}</option>
                    <option value="60">{lang === "ar" ? "ساعة (موصى به)" : "1 hour (Rec)"}</option>
                    <option value="180">{lang === "ar" ? "3 ساعات" : "3 hours"}</option>
                    <option value="360">{lang === "ar" ? "6 ساعات" : "6 hours"}</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.backupPin}
          </label>
          <input
            type="tel"
            inputMode="numeric"
            dir="ltr"
            value={staffPin}
            onChange={(e) => setStaffPin(e.target.value)}
            className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
            placeholder={t.backupPinPlaceholder}
          />
        </div>
        </>)}

        {isLinks && (<>
        {/* Growth & Back of Card */}
        <div className="space-y-4">
          {/* Quick QR Print Link */}
          <div className="rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[14px] font-bold text-[#1C1917]">
                {lang === "ar" ? "كود QR الكاشير للطباعة" : "Printable Counter QR"}
              </p>
              <p className="text-[12px] text-[#57534E]">
                {lang === "ar"
                  ? "اطبع ورقة الكود وحطها على الكاشير عشان العملاء يمسحوها ويسجلوا في ثواني."
                  : "Print your counter sheet so customers scan and join in seconds."}
              </p>
            </div>
            <Link
              href="/app/qr"
              className="shrink-0 min-h-[42px] px-4 rounded-[12px] bg-[#1C1917] text-white text-[13px] font-semibold inline-flex items-center justify-center"
            >
              {lang === "ar" ? "افتح واطبع الكود" : "Open & Print QR"}
            </Link>
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-[16px] font-bold text-[#1C1917]">
              {lang === "ar" ? "النمو وظهر الكارت" : "Growth & back of card"}
            </h3>
            <p className="text-[12.5px] text-[#57534E]">
              {lang === "ar"
                ? "الروابط دي بتظهر تحت كارت العميل وجوه Apple Wallet و Google Wallet عشان تزود التقييمات وتجيب عملاء جدد."
                : "These links appear under the customer card and inside Apple Wallet & Google Wallet to boost reviews and referrals."}
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-google-review"
              className="block text-[14px] font-medium mb-1"
            >
              {lang === "ar"
                ? "رابط تقييم خرائط جوجل (اختياري)"
                : "Google Maps review URL (optional)"}
            </label>
            <input
              id="settings-google-review"
              type="url"
              dir="ltr"
              value={googleReviewUrl}
              onChange={(e) => setGoogleReviewUrl(e.target.value)}
              placeholder="https://g.page/r/..."
              className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
            />
            <label className="mt-2 flex min-h-[40px] items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={reviewShieldEnabled}
                onChange={(e) => setReviewShieldEnabled(e.target.checked)}
                className="w-[18px] h-[18px] accent-[#A8532A] shrink-0"
              />
              <span className="text-[12.5px] font-medium text-[#1C1917]">
                {lang === "ar"
                  ? "تفعيل درع التقييمات الذكي (Smart Review Shield 🛡️): 4–5★ تروح لجوجل، و1–3★ توصلك كشكوى خاصة في التحليلات"
                  : "Enable Smart Review Shield 🛡️: 4–5★ go to Google Maps; 1–3★ arrive privately in Analytics"}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="settings-shop-phone"
                className="block text-[14px] font-medium mb-1"
              >
                {lang === "ar"
                  ? "واتساب / تليفون المحل (اختياري)"
                  : "Shop WhatsApp / phone (optional)"}
              </label>
              <input
                id="settings-shop-phone"
                type="tel"
                dir="ltr"
                value={shopPhone}
                onChange={(e) => setShopPhone(e.target.value)}
                placeholder="01012345678"
                className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="settings-instagram"
                className="block text-[14px] font-medium mb-1"
              >
                {lang === "ar"
                  ? "إنستجرام أو الموقع (اختياري)"
                  : "Instagram or website (optional)"}
              </label>
              <input
                id="settings-instagram"
                type="url"
                dir="ltr"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://instagram.com/..."
                className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="settings-menu-url"
              className="block text-[14px] font-medium mb-1"
            >
              {lang === "ar"
                ? "رابط المنيو (اختياري — لصفحة الـ Bio Link)"
                : "Menu URL (optional — shown on your Bio Link page)"}
            </label>
            <input
              id="settings-menu-url"
              type="url"
              dir="ltr"
              value={menuUrl}
              onChange={(e) => setMenuUrl(e.target.value)}
              placeholder="https://..."
              className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
            />
          </div>

          <div className="rounded-[16px] border border-[#A8532A]/30 bg-[#FFF8F3] p-4 space-y-2.5">
            <div className="space-y-0.5">
              <p className="text-[14px] font-bold text-[#1C1917]">
                {lang === "ar"
                  ? "صفحة الـ Bio Link للإنستجرام (بديل Linktree) 🔗"
                  : "Instagram Bio Link page (Linktree alternative) 🔗"}
              </p>
              <p className="text-[12px] text-[#57534E]">
                {lang === "ar"
                  ? "لينك واحد تحطه في بايو الإنستجرام يجمع كارت الولاء + المنيو + واتساب + كل فروعك على الخريطة."
                  : "One link for your Instagram bio combining your loyalty card, menu, WhatsApp, and branches."}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <code
                dir="ltr"
                className="flex-1 min-w-0 truncate px-3 py-2.5 rounded-[10px] bg-white border border-[#EAE4DC] text-[12.5px] font-mono text-[#1C1917]"
              >
                {`${typeof window !== "undefined" ? window.location.origin : "https://seal-eg.vercel.app"}/b/${slug}`}
              </code>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const url = `${typeof window !== "undefined" ? window.location.origin : "https://seal-eg.vercel.app"}/b/${slug}`;
                    void navigator.clipboard?.writeText(url);
                    setBioCopied(true);
                    setTimeout(() => setBioCopied(false), 1800);
                  }}
                  className="min-h-[40px] px-3.5 rounded-[10px] bg-white border border-[#EAE4DC] text-[12.5px] font-semibold text-[#1C1917] cursor-pointer"
                >
                  {bioCopied
                    ? lang === "ar"
                      ? "اتنسخ ✓"
                      : "Copied ✓"
                    : lang === "ar"
                      ? "نسخ اللينك"
                      : "Copy"}
                </button>
                <a
                  href={`/b/${slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3.5 rounded-[10px] bg-[#A8532A] hover:bg-[#934621] text-white text-[12.5px] font-semibold inline-flex items-center"
                >
                  {lang === "ar" ? "معاينة" : "Preview"}
                </a>
              </div>
            </div>
          </div>

          <div className="rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] p-4 space-y-3">
            <label className="flex min-h-[44px] items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={referralEnabled}
                onChange={(e) => setReferralEnabled(e.target.checked)}
                className="w-[18px] h-[18px] accent-[#A8532A] shrink-0"
              />
              <span className="space-y-0.5">
                <span className="block text-[14px] font-semibold text-[#1C1917]">
                  {lang === "ar"
                    ? "تفعيل «ادعو صاحبك على واتساب»"
                    : "Enable WhatsApp “Refer a friend”"}
                </span>
                <span className="block text-[12px] text-[#57534E]">
                  {lang === "ar"
                    ? "لما عميل يبعت لينك الدعوة وصاحبه يسجل، العميل بياخد مكافأة فورية تلقائي."
                    : "When a friend joins through a member’s invite link, the member automatically gets a bonus."}
                </span>
              </span>
            </label>

            {referralEnabled && (
              <div>
                <label
                  htmlFor="settings-referral-bonus"
                  className="block text-[13px] font-medium text-[#1C1917] mb-1"
                >
                  {lang === "ar"
                    ? mode === "points"
                      ? "مكافأة الدعوة (نقاط لكل صديق)"
                      : "مكافأة الدعوة (أختام لكل صديق)"
                    : mode === "points"
                      ? "Bonus per invited friend (points)"
                      : "Bonus per invited friend (stamps)"}
                </label>
                <input
                  id="settings-referral-bonus"
                  type="number"
                  min={1}
                  max={mode === "points" ? 500 : 5}
                  dir="ltr"
                  value={referralBonus}
                  onChange={(e) => setReferralBonus(e.target.value)}
                  className="w-full sm:w-40 h-[44px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-white text-[14px] tabular-nums"
                />
              </div>
            )}
          </div>
        </div>

        </>)}
        {showMessages && (<>
        <div className="pt-1 space-y-2">
          <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
            {t.comebackSection}
          </h2>
          <p className="text-[12px] text-[#57534E]">{t.comebackHint}</p>
          <p className="text-[11.5px] text-[#57534E] tabular-nums">
            {lang === "ar" ? "آخر تشغيل" : "Last run"}:{" "}
            {formatAutoRun(automationRuns?.comeback?.lastRunAt)} ·{" "}
            {lang === "ar" ? "التشغيل القادم" : "Next run"}:{" "}
            {formatAutoRun(nextCronRunIso("comeback"))}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-[44px] items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={comebackEnabled}
                onChange={(e) => setComebackEnabled(e.target.checked)}
                className="w-[18px] h-[18px] accent-[#A8532A]"
              />
              <span className="text-[13px] font-semibold">{t.comebackToggle}</span>
            </label>
            <button
              type="button"
              onClick={() => setComebackTestOpen((prev) => !prev)}
              className="min-h-[40px] px-3.5 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] hover:bg-[#F3EFEA] text-[12.5px] font-semibold text-[#1C1917] cursor-pointer"
            >
              {lang === "ar" ? "إرسال تجربة" : "Send a test"}
            </button>
          </div>
          {comebackTestOpen && (
            <div className="rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] p-3 space-y-2">
              <p className="text-[12px] text-[#57534E]">{t.comebackTestHint}</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  dir="auto"
                  value={testQuery}
                  onChange={(e) => setTestQuery(e.target.value)}
                  placeholder={t.comebackTestPlaceholder}
                  className="w-full sm:flex-1 min-w-0 min-h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-white"
                />
                <button
                  type="button"
                  onClick={() => void sendTest()}
                  disabled={testBusy || !testQuery.trim()}
                  className="h-[44px] px-4 rounded-[12px] bg-[#1C1917] text-white text-[13px] font-semibold disabled:opacity-50 shrink-0 cursor-pointer"
                >
                  {testBusy ? t.comebackSending : lang === "ar" ? "ابعت التجربة" : "Send test"}
                </button>
              </div>
              {testResult?.kind === "multiple" && (
                <div className="space-y-1.5">
                  <p className="text-[12px] text-[#57534E]">{t.comebackPick}</p>
                  <div className="flex flex-wrap gap-2">
                    {(testResult.options || []).map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => void sendTest(option.id)}
                        className="h-9 px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold cursor-pointer"
                      >
                        {option.name || "—"}
                        {option.phone_last4 ? ` · ${option.phone_last4}` : ""}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {testResult && testResult.kind !== "multiple" && (
                <p
                  className={`text-[12px] font-medium ${
                    testResult.kind === "ok" ? "text-emerald-700" : "text-[#C0362C]"
                  }`}
                  dir="auto"
                  role="status"
                >
                  {testResult.text}
                </p>
              )}
              {testResult?.kind === "ok" &&
                delivery &&
                (delivery.apple?.status === "FAILED" ||
                  delivery.google?.status === "FAILED") && (
                  <p className="text-[12px] font-medium text-[#C0362C]" dir="auto">
                    {t.deliveryFailed}
                    {delivery.apple?.status === "FAILED" && delivery.apple?.error
                      ? ` · Apple: ${delivery.apple.error}`
                      : ""}
                    {delivery.google?.status === "FAILED" && delivery.google?.error
                      ? ` · Google: ${delivery.google.error}`
                      : ""}
                  </p>
                )}
            </div>
          )}
          <div>
            <label className="block text-[12px] text-[#57534E] mb-1">
              {t.comebackDays}
            </label>
            <input
              type="number"
              min={7}
              max={120}
              dir="ltr"
              value={comebackDays}
              onChange={(e) => setComebackDays(e.target.value)}
              className="w-full h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#57534E] mb-1">
              {t.comebackMessage}
            </label>
            <textarea
              value={comebackMessage}
              onChange={(e) => setComebackMessage(e.target.value)}
              rows={2}
              dir="auto"
              className="w-full min-w-0 px-3.5 py-2.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px] leading-6 resize-y"
            />
            <p className="mt-1 text-[12px] text-[#57534E]">{t.comebackMessageHint}</p>
          </div>
        </div>

        {/* Automatic Birthday Reward */}
        <div className="pt-4 border-t border-[#EAE4DC] space-y-2.5">
          <div className="space-y-0.5">
            <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
              {lang === "ar"
                ? "مكافأة عيد الميلاد أوتوماتيك 🎂"
                : "Automatic Birthday Reward 🎂"}
            </h2>
            <p className="text-[12px] text-[#57534E]">
              {lang === "ar"
                ? "كل عميل يكتب يوم وشهر ميلاده وقت التسجيل، يوصله إشعار وهدية أوتوماتيك يوم عيد ميلاده."
                : "Customers who add their birth day & month receive an automatic Wallet alert and bonus on their birthday."}
            </p>
            <p className="text-[11.5px] text-[#57534E] tabular-nums pt-0.5">
              {lang === "ar" ? "آخر تشغيل" : "Last run"}:{" "}
              {formatAutoRun(automationRuns?.birthday?.lastRunAt)} ·{" "}
              {lang === "ar" ? "التشغيل القادم" : "Next run"}:{" "}
              {formatAutoRun(nextCronRunIso("birthday"))}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-[44px] items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={birthdayEnabled}
                onChange={(e) => setBirthdayEnabled(e.target.checked)}
                className="w-[18px] h-[18px] accent-[#A8532A]"
              />
              <span className="text-[13px] font-semibold">
                {lang === "ar" ? "تفعيل هدية عيد الميلاد" : "Enable birthday rewards"}
              </span>
            </label>
            <button
              type="button"
              onClick={() => setBdayTestOpen((prev) => !prev)}
              className="min-h-[40px] px-3.5 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] hover:bg-[#F3EFEA] text-[12.5px] font-semibold text-[#1C1917] cursor-pointer"
            >
              {lang === "ar" ? "إرسال تجربة" : "Send a test"}
            </button>
          </div>
          {bdayTestOpen && (
            <div className="rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] p-3 space-y-2">
              <p className="text-[12px] text-[#57534E]">
                {lang === "ar"
                  ? "اكتب اسم أو رقم موبايل أو لينك كارت عميل لتجربة رسالة عيد الميلاد (مش هيضيف أختام أو نقاط)."
                  : "Enter a member name, phone, or card link to preview the birthday Wallet alert (does not award bonus or mark sent)."}
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  dir="auto"
                  value={bdayTestQuery}
                  onChange={(e) => setBdayTestQuery(e.target.value)}
                  placeholder={t.comebackTestPlaceholder}
                  className="w-full sm:flex-1 min-w-0 min-h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-white"
                />
                <button
                  type="button"
                  onClick={() => void sendBirthdayTest()}
                  disabled={bdayTestBusy || !bdayTestQuery.trim()}
                  className="h-[44px] px-4 rounded-[12px] bg-[#1C1917] text-white text-[13px] font-semibold disabled:opacity-50 shrink-0 cursor-pointer"
                >
                  {bdayTestBusy
                    ? lang === "ar"
                      ? "بنبعت..."
                      : "Sending..."
                    : lang === "ar"
                      ? "ابعت التجربة"
                      : "Send test"}
                </button>
              </div>
              {bdayTestResult?.kind === "multiple" && (
                <div className="space-y-1.5">
                  <p className="text-[12px] text-[#57534E]">{t.comebackPick}</p>
                  <div className="flex flex-wrap gap-2">
                    {(bdayTestResult.options || []).map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => void sendBirthdayTest(option.id)}
                        className="h-9 px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold cursor-pointer"
                      >
                        {option.name || "—"}
                        {option.phone_last4 ? ` · ${option.phone_last4}` : ""}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {bdayTestResult && bdayTestResult.kind !== "multiple" && (
                <p
                  className={`text-[12px] font-medium ${
                    bdayTestResult.kind === "ok" ? "text-emerald-700" : "text-[#C0362C]"
                  }`}
                  dir="auto"
                  role="status"
                >
                  {bdayTestResult.text}
                </p>
              )}
            </div>
          )}
          {birthdayEnabled && (
            <>
              <div>
                <label className="block text-[12px] text-[#57534E] mb-1">
                  {lang === "ar"
                    ? mode === "points"
                      ? "نقاط هدية عيد الميلاد (0 = رسالة بس)"
                      : "أختام هدية عيد الميلاد (0 = رسالة بس)"
                    : mode === "points"
                      ? "Birthday bonus points (0 = message only)"
                      : "Birthday bonus stamps (0 = message only)"}
                </label>
                <input
                  type="number"
                  min={0}
                  max={mode === "points" ? 500 : 10}
                  dir="ltr"
                  value={birthdayBonus}
                  onChange={(e) => setBirthdayBonus(e.target.value)}
                  className="w-full sm:w-40 h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#57534E] mb-1">
                  {lang === "ar"
                    ? "رسالة عيد الميلاد (اختياري — لو فاضية هنستخدم رسالة مصري بإيموجي 🎉)"
                    : "Custom birthday message (optional)"}
                </label>
                <textarea
                  value={birthdayMessage}
                  onChange={(e) => setBirthdayMessage(e.target.value)}
                  rows={2}
                  dir="auto"
                  placeholder={
                    lang === "ar"
                      ? "كل سنة وإنت طيب يا {name}! 🎂 {bonus} في {shop}"
                      : "Happy Birthday {name}! 🎂 {bonus} at {shop}"
                  }
                  className="w-full min-w-0 px-3.5 py-2.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px] leading-6 resize-y"
                />
              </div>
            </>
          )}
        </div>

        </>)}
        {shopMsg && (
          <p
            className={`text-[13px] font-medium ${
              shopMsg.ok ? "text-emerald-700" : "text-[#C0362C]"
            }`}
            role="alert"
          >
            {shopMsg.kind === "saved" ? t.saved : shopMsg.text}
          </p>
        )}

        <div className="sticky bottom-3 z-10 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full h-[52px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[16px] font-semibold transition-colors cursor-pointer disabled:opacity-60 shadow-[0_8px_24px_rgba(168,83,42,0.28)]"
          >
            {saving
              ? t.saving
              : showPrograms
              ? t.savePrograms
              : showMessages
              ? t.saveMessages
              : t.saveShop}
          </button>
        </div>
      </form>

      </div>

      {isSecurity && (<>
      {/* Plan & Billing Card */}
      <section className="bg-white rounded-[22px] p-5 border border-[#EAE4DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
            {lang === "ar" ? "الباقة والاشتراك والفواتير" : "Plan, billing & invoices"}
          </h2>
          <p className="text-[12.5px] text-[#57534E]">
            {lang === "ar"
              ? "شوف حالة اشتراكك أو جدّد الباقة أو نزّل الفواتير."
              : "Check your subscription status, renew your plan, or view invoices."}
          </p>
        </div>
        <Link
          href="/app/billing"
          className="shrink-0 min-h-[44px] px-5 rounded-[12px] bg-[#1C1917] text-white text-[13.5px] font-semibold inline-flex items-center justify-center"
        >
          {lang === "ar" ? "إدارة الباقة" : "Manage plan"}
        </Link>
      </section>

      {/* Owner Account */}
      <section className="bg-white rounded-[22px] p-6 border border-[#EAE4DC] space-y-6">
        <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
          {t.accountSection}
        </h2>

        <form onSubmit={handleUpdateEmail} noValidate className="space-y-3">
          <div>
            <label className="block text-[13px] font-medium mb-1">
              {t.currentEmail}
            </label>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-[46px] px-4 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
            />
          </div>
          {emailMsg && (
            <p
              className={`text-[13px] font-medium ${
                emailMsg.ok ? "text-emerald-700" : "text-[#C0362C]"
              }`}
              role="alert"
            >
              {emailMsg.text}
            </p>
          )}
          <button
            type="submit"
            disabled={emailBusy}
            className="min-h-[44px] px-5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-semibold text-[#1C1917] cursor-pointer disabled:opacity-60"
          >
            {emailBusy ? t.saving : t.updateEmail}
          </button>
        </form>

        <div className="border-t border-[#EAE4DC] pt-5">
          <form onSubmit={handleUpdatePassword} noValidate className="space-y-3">
            <div>
              <label className="block text-[13px] font-medium mb-1">
                {t.newPassword}
              </label>
              <input
                type="password"
                dir="ltr"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-[46px] px-4 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium mb-1">
                {t.confirmPassword}
              </label>
              <input
                type="password"
                dir="ltr"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-[46px] px-4 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
              />
            </div>
            {pwMsg && (
              <p
                className={`text-[13px] font-medium ${
                  pwMsg.ok ? "text-emerald-700" : "text-[#C0362C]"
                }`}
                role="alert"
              >
                {pwMsg.text}
              </p>
            )}
            <button
              type="submit"
              disabled={pwBusy}
              className="min-h-[44px] px-5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-semibold text-[#1C1917] cursor-pointer disabled:opacity-60"
            >
              {pwBusy ? t.saving : t.updatePassword}
            </button>
          </form>
        </div>
      </section>

      {/* Danger Zone: Delete Shop */}
      <form
        onSubmit={handleDeleteShop}
        noValidate
        className="bg-white rounded-[22px] p-6 border border-red-200 space-y-4"
      >
        <h2 className="font-display text-[17px] font-bold text-[#C0362C]">
          {t.dangerSection}
        </h2>
        <p className="text-[13px] text-[#57534E] leading-relaxed">
          {t.dangerDesc(name.trim() || shop.name)}
        </p>
        <input
          type="text"
          value={confirmName}
          onChange={(e) => setConfirmName(e.target.value)}
          placeholder={t.confirmPlaceholder}
          className="w-full h-[46px] px-4 rounded-[12px] border border-red-200 bg-red-50/30 text-[14px]"
        />
        {deleteErr && (
          <p className="text-[13px] text-[#C0362C] font-medium" role="alert">
            {deleteErr}
          </p>
        )}
        <button
          type="submit"
          disabled={deleting || confirmName.trim() !== (name.trim() || shop.name)}
          className="w-full h-[46px] rounded-[12px] bg-[#C0362C] text-white text-[14px] font-semibold cursor-pointer disabled:opacity-40"
        >
          {deleting ? t.deleting : t.deleteBtn}
        </button>
      </form>
      </>)}

    </div>
  );
}
