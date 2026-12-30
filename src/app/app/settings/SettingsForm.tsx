"use client";

import { useRef, useState } from "react";
import { revealField } from "@/lib/reveal";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n";
import { LogoutButton } from "@/components/LogoutButton";
import { mapAuthError } from "@/lib/auth-errors";
import { logoRadius, parseLogoShape, type LogoShape } from "@/lib/logo-shape";
import { parseShopGrowth } from "@/lib/shop-extras";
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
  logo_shape?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  radius_meters?: number | string | null;
  comeback_enabled?: boolean | null;
  comeback_days?: number | string | null;
  comeback_message?: string | null;
  passlet_template_id?: string | null;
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
}: {
  shop: ShopSettings;
  ownerEmail: string;
  /**
   * Which blocks this page owns. The card and its design live on Programs, the
   * come-back message lives on Messages, and everything you set once stays on
   * Settings. One form, so the save is identical wherever it is shown.
   */
  section?: "programs" | "settings" | "messages";
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang] ?? copy.en;
  const showPrograms = section === "programs";
  const showSettings = section === "settings";
  const showMessages = section === "messages";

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
  const [googleReviewUrl, setGoogleReviewUrl] = useState(initialGrowth.googleReviewUrl);
  const [shopPhone, setShopPhone] = useState(initialGrowth.shopPhone);
  const [instagramUrl, setInstagramUrl] = useState(initialGrowth.instagramUrl);
  const [referralEnabled, setReferralEnabled] = useState(initialGrowth.referralEnabled);
  const [referralBonus, setReferralBonus] = useState(String(initialGrowth.referralBonus));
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
  const [templateId, setTemplateId] = useState(
    shop.passlet_template_id ? String(shop.passlet_template_id) : ""
  );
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
        passlet_message?: string | null;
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
      // Say exactly what the server did: which token it used, and what Passlet
      // said back. Without this a missing variable and a missing scope look
      // identical from here.
      const detail = [
        data.status ? `HTTP ${data.status}` : null,
        code || null,
        data.passlet_message || null,
      ]
        .filter(Boolean)
        .join(" · ");
      const text =
        code === "no_pass"
          ? t.comebackNoPass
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
  // The outline the owner picked for the logo, at the crop step. It travels
  // with the logo to every surface.
  const [logoShape, setLogoShape] = useState<LogoShape>(() =>
    parseLogoShape(shop.logo_shape)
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

    if (cleanName.length < 2) {
      setShopMsg({ ok: false, text: t.errName });
      return;
    }
    if (!/^[a-z0-9-]{3,40}$/.test(cleanSlug)) {
      setShopMsg({ ok: false, text: t.errSlugFormat });
      revealField(slugRef.current);
      return;
    }
    // The one field with no check of its own: emptying it used to come back as
    // a generic "check your data" with nothing said about this field.
    if (rewardLabel.trim().length < 2) {
      setShopMsg({ ok: false, text: t.errRewardLabel });
      return;
    }

    // Nothing on this page changes the card type, and a switch made on the card
    // page leaves every member's balance alone, so there is nothing to convert.

    // A row with a count and no text is still the owner's intent: keep it and
    // let the card show the reward name on that rung.
    const cleanTiers = tiers
      .map((tier) => ({ at: Number(tier.at), label: tier.label.trim() }))
      .filter((tier) => Number.isFinite(tier.at) && tier.at > 0)
      .sort((a, b) => a.at - b.at);

    setSaving(true);
    try {
      const res = await fetch("/api/owner/shop", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: shop.id,
          name: cleanName,
          slug: cleanSlug,
          brand_color: brandColor,
          logo_url: logoUrl.trim(),
          reward_target: rewardTarget,
          reward_label: rewardLabel.trim(),
          location_message: shopAddress.trim(),
          hours: shopHours.trim(),
          staff_pin: staffPin.trim(),
          reward_tiers: cleanTiers,
          stamp_shape: isRewardIcon(stampShape) ? stampShape : DEFAULT_REWARD_ICON,
          logo_shape: logoShape,
          loyalty_mode: mode,
          egp_per_point:
            egpPerPoint.trim() === "" ? 10 : Number(egpPerPoint),
          points_target:
            pointsTarget.trim() === "" ? 500 : Number(pointsTarget),
          passlet_template_id: templateId.trim(),
          comeback_enabled: comebackEnabled,
          comeback_days: comebackDays.trim() === "" ? 21 : Number(comebackDays),
          comeback_message: comebackMessage.trim(),
          ...(showSettings
            ? {
                growth: {
                  googleReviewUrl: googleReviewUrl.trim(),
                  shopPhone: shopPhone.trim(),
                  instagramUrl: instagramUrl.trim(),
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
        }),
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
    <div className="space-y-6 pb-6">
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
            {showPrograms ? t.programsHeading : t.shopSection}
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

      {showSettings && (<>

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.shopSlug}
          </label>
          <input
            ref={slugRef}
            type="text"
            dir="ltr"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] font-mono text-[14px]"
          />
          <p className="mt-1 text-[12px] text-[#57534E]">{t.shopSlugHint}</p>
        </div>

        </>)}
        {showSettings && (<>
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

        {/* Growth & Back of Card */}
        <div className="pt-3 border-t border-[#EAE4DC] space-y-4">
          <div className="space-y-1">
            <h3 className="font-display text-[16px] font-bold text-[#1C1917]">
              {lang === "ar" ? "النمو وظهر الكارت" : "Growth & back of card"}
            </h3>
            <p className="text-[12.5px] text-[#57534E]">
              {lang === "ar"
                ? "الروابط دي بتظهر تحت كارت العميل وجوه Google Wallet عشان تزود التقييمات وتجيب عملاء جدد."
                : "These links appear under the customer card and inside Google Wallet to boost reviews and referrals."}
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

        <details className="rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4]/60 px-4 py-3">
          <summary className="cursor-pointer min-h-[32px] text-[13px] font-semibold text-[#57534E] select-none">
            {lang === "ar"
              ? "إعدادات متقدمة: قالب كارت المحفظة"
              : "Advanced: Wallet pass template"}
          </summary>
          <div className="pt-3 space-y-2">
            <p className="text-[12px] text-[#57534E]">{t.templateHint}</p>
            <div>
              <label
                htmlFor="wallet-template-id"
                className="block text-[12px] text-[#57534E] mb-1"
              >
                {t.templateLabel}
              </label>
              <input
                id="wallet-template-id"
                type="text"
                dir="ltr"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                placeholder="tpl_..."
                className="w-full h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-white text-[13px]"
              />
            </div>
          </div>
        </details>

        </>)}
        {showMessages && (<>
        <div className="pt-1 space-y-2">
          <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
            {t.comebackSection}
          </h2>
          <p className="text-[12px] text-[#57534E]">{t.comebackHint}</p>
          <label className="inline-flex min-h-[44px] items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={comebackEnabled}
              onChange={(e) => setComebackEnabled(e.target.checked)}
              className="w-[18px] h-[18px] accent-[#A8532A]"
            />
            <span className="text-[13px] font-semibold">{t.comebackToggle}</span>
          </label>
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
          <div className="pt-1 space-y-1.5">
            <label className="block text-[12px] text-[#57534E]">
              {t.comebackTestHint}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                dir="auto"
                value={testQuery}
                onChange={(e) => setTestQuery(e.target.value)}
                placeholder={t.comebackTestPlaceholder}
                className="w-full sm:flex-1 min-w-0 min-h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4]"
              />
              <button
                type="button"
                onClick={() => void sendTest()}
                disabled={testBusy || !testQuery.trim()}
                className="h-[44px] px-4 rounded-[12px] bg-[#1C1917] text-white text-[13px] font-semibold disabled:opacity-50 shrink-0"
              >
                {testBusy ? t.comebackSending : t.comebackTest}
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
                      className="h-9 px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold"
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
                  testResult.kind === "ok" ? "text-[#1C1917]" : "text-[#C0362C]"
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
        </div>


        </>)}
        {showSettings && (<>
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

        <button
          type="submit"
          disabled={saving}
          className="w-full h-[52px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[16px] font-semibold transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving
            ? t.saving
            : showPrograms
            ? t.savePrograms
            : showMessages
            ? t.saveMessages
            : t.saveShop}
        </button>
      </form>

      </div>

      {showSettings && (<>
      {/* Owner Account */}
      <section className="bg-white rounded-[22px] p-6 border border-[#EAE4DC] space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
            {t.accountSection}
          </h2>
          <LogoutButton />
        </div>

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
