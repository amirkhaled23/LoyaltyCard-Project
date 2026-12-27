"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n";
import { mapAuthError } from "@/lib/auth-errors";
import { BrandColorPicker } from "@/components/BrandColorPicker";
import { CardPreview } from "@/components/CardPreview";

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
  reward_tiers?: unknown;
  stamp_value_egp?: number | string | null;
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
}

const copy = {
  en: {
    shopSection: "Shop details",
    programsHeading: "The card",
    messagesHeading: "Come-back message",
    shopName: "Shop name",
    shopSlug: "Shop code (slug)",
    shopSlugHint: "Lowercase letters, numbers, and dashes only (3–40 chars). Used in /j/ and /s/ links.",
    brandColor: "Brand color",
    rewardTarget: "Stamps for reward",
    rewardLabel: "Reward name (large on the card)",
    rewardLabelHint:
      "The big line on the card: what the customer is working towards. Works for a coffee, a haircut or a gym session.",
    ladderSection: "Reward ladder",
    ladderHint:
      "Two or more rewards show a ladder on the card, so the member always has a next step. Leave a row blank to skip it.",
    tierAt: "Stamps",
    tierLabel: "Reward",
    loyaltySection: "How members earn",
    loyaltyHint:
      "Stamps: one tap per visit. Points: the staff type what the customer spent, and it turns into points.",
    modeStamps: "Stamps",
    modePoints: "Points",
    modeBoth: "Both",
    egpPerPoint: "Pounds per point (EGP)",
    egpPerPointHint: "At 10, every 10 EGP spent earns 1 point.",
    pointsTarget: "Points for a reward",
    pointsTargetHint: "How many points a member needs before the reward is theirs.",
    stampValue: "Value of one stamp (EGP)",
    stampValueHint:
      "Turns the member's stamps into pounds on the card, e.g. 6 stamps = EGP 30. Leave blank to hide the money line.",
    locationSection: "Shop location",
    locationHint:
      "Stand in the shop, tap the button, and the shop's spot is saved. Members standing that close see a reminder on their card.",
    useMyLocation: "Use my current location",
    locating: "Finding you...",
    locationSaved: "Location saved",
    locationFailed: "Could not read your location. Allow location access and try again.",
    locationRadius: "How close counts as nearby (metres)",
    locationNotSet: "No location saved yet.",
    comebackSection: "Come-back message",
    comebackHint:
      "Once a day we send a wallet message to members who have not been in for a while. They see it on their phone without opening anything.",
    comebackToggle: "Send it",
    comebackDays: "After how many days away",
    comebackMessage: "What it says",
    comebackMessageHint:
      "Optional. Leave blank for a built-in line. {name}, {shop} and {days} are filled in for you.",
    comebackTest: "Send a test now",
    comebackTestHint:
      "Type a name, a phone number, or paste the member's card link. The message goes to that one pass right away, with the text above - saved or not.",
    comebackTestPlaceholder: "Name, phone, or card link",
    comebackSending: "Sending...",
    comebackSent: "Sent",
    deliveryFailed: "The wallet did not take it",
    comebackPick: "Which one?",
    comebackNotFound: "No member matched that.",
    comebackNoPass: "That member has no wallet pass yet.",
    comebackScope: "Passlet refused the send. The token is missing the notifications permission.",
    templateSection: "Wallet template for this shop",
    templateHint:
      "Only needed for a shop with its own lock-screen location. Paste the Passlet template id this shop should issue from. Leave blank to use the shared template.",
    templateLabel: "Passlet template id",
    migrationPending:
      "Saved, except these settings need a one-time database update before they can show on cards:",
    shopAddress: "Shop address",
    shopAddressHint:
      "Shown on the customer card with a directions button. Leave blank to hide it.",
    logoSection: "Logo",
    uploadLogo: "Upload logo",
    uploading: "Uploading...",
    logoHint: "PNG, JPG, WebP, or SVG — max 2 MB",
    logoUrlLabel: "Or paste logo URL (optional)",
    backupPin: "Backup shop PIN (optional)",
    backupPinPlaceholder: "Leave blank to keep current",
    saveShop: "Save shop settings",
    saving: "Saving...",
    saved: "Saved successfully",
    saveError: "Could not save changes",
    slugTaken: "That shop code is already taken — choose another",
    errSlugFormat: "Shop code must be 3–40 lowercase letters, numbers, or dashes",
    errName: "Shop name must be at least 2 characters",
    accountSection: "Owner account",
    currentEmail: "Email address",
    updateEmail: "Update email",
    emailUpdated: "Confirmation links sent — check both your old and new inbox to confirm.",
    errEmail: "Enter a valid email address",
    newPassword: "New password",
    confirmPassword: "Confirm new password",
    updatePassword: "Change password",
    passwordUpdated: "Password updated successfully",
    errPasswordLen: "Password must be at least 8 characters",
    errPasswordMatch: "Passwords do not match",
    dangerSection: "Danger zone",
    dangerDesc: (name: string) =>
      `Deleting your shop permanently removes all members, stamp history, staff accounts, and invoices. Type "${name}" to confirm.`,
    confirmPlaceholder: "Type exact shop name",
    deleteBtn: "Delete shop permanently",
    deleting: "Deleting...",
    deleteErr: "Could not delete shop — make sure the name matches exactly.",
  },
  ar: {
    shopSection: "بيانات المحل",
    programsHeading: "الكارت",
    messagesHeading: "رسالة الرجوع",
    shopName: "اسم المحل",
    shopSlug: "كود المحل (slug)",
    shopSlugHint: "حروف إنجليزية صغيرة وأرقام وشرطة بس (3 إلى 40 حرف). بيظهر في روابط /j/ و /s/.",
    brandColor: "لون المحل",
    rewardTarget: "كام ستامب على المكافأة؟",
    rewardLabel: "اسم المكافأة (اللي بيظهر كبير على الكارت)",
    rewardLabelHint:
      "السطر الكبير على الكارت: الزبون بيجمع عشانه. تنفع قهوة أو حلاقة أو حصة جيم.",
    ladderSection: "سلم المكافآت",
    ladderHint:
      "لو حطيت مكافأتين أو أكتر بيظهر سلم على الكارت، فالزبون دايمًا شايف الخطوة اللي بعدها. سيب السطر فاضي لو مش عايزه.",
    tierAt: "أختام",
    tierLabel: "المكافأة",
    loyaltySection: "العميل بيجمع إزاي",
    loyaltyHint:
      "ستامبس: دوسة كل زيارة. نقاط: الموظف بيكتب المبلغ اللي الزبون دفعه ويتحول نقاط.",
    modeStamps: "ستامبس",
    modePoints: "نقاط",
    modeBoth: "الاتنين",
    egpPerPoint: "كام جنيه للنقطة",
    egpPerPointHint: "لو ١٠، كل ١٠ جنيه تبقى نقطة.",
    pointsTarget: "كام نقطة للمكافأة",
    pointsTargetHint: "عدد النقاط اللي الزبون محتاجها قبل ما المكافأة تبقى ليه.",
    stampValue: "قيمة الختم بالجنيه",
    stampValueHint:
      "بتحوّل أختام الزبون لفلوس على الكارت، مثلاً 6 أختام = 30 ج.م. سيبه فاضي لو مش عايز السطر ده.",
    locationSection: "مكان المحل",
    locationHint:
      "اقف في المحل ودوس الزرار، ومكانه هيتحفظ. الزبون اللي يبقى قريب بالمسافة دي بيشوف تنبيه على كارت.",
    useMyLocation: "استخدم مكاني الحالي",
    locating: "بندور على مكانك...",
    locationSaved: "المكان اتحفظ",
    locationFailed: "مش عارفين نقرا مكانك. اسمح بالوصول للموقع وجرب تاني.",
    locationRadius: "المسافة اللي تعتبر قريب (بالمتر)",
    locationNotSet: "مفيش مكان محفوظ لسه.",
    comebackSection: "رسالة الرجوع",
    comebackHint:
      "مرة كل يوم بنبعت رسالة على المحفظة للزباين اللي بقالهم فترة مجوش. بيشوفوها على الموبايل من غير ما يفتحوا حاجة.",
    comebackToggle: "ابعتها",
    comebackDays: "بعد كام يوم غياب",
    comebackMessage: "بتقول ايه",
    comebackMessageHint:
      "اختياري. سيبه فاضي وهنكتب سطر جاهز. {name} و{shop} و{days} بيتحطوا لوحدهم.",
    comebackTest: "ابعت تجربة دلوقتي",
    comebackTestHint:
      "اكتب اسم أو رقم موبايل أو الزق لينك الكارت. الرسالة بتروح للكارت ده على طول، بالنص اللي فوق - اتحفظ أو لأ.",
    comebackTestPlaceholder: "اسم، رقم، أو لينك الكارت",
    comebackSending: "بنبعت...",
    comebackSent: "اتبعتت",
    deliveryFailed: "المحفظة مارضيتش تستقبلها",
    comebackPick: "أنهي واحد؟",
    comebackNotFound: "مفيش عضو بالبيانات دي.",
    comebackNoPass: "العضو ده معندوش كارت محفظة لسه.",
    comebackScope: "باسلت رفضت الإرسال. التوكن ناقصه صلاحية الإشعارات.",
    templateSection: "قالب المحفظة بتاع المحل",
    templateHint:
      "محتاجه بس لو المحل له مكان خاص يظهر على شاشة القفل. الزق رقم القالب من باسلت اللي المحل يصدر منه. سيبه فاضي لاستخدام القالب المشترك.",
    templateLabel: "رقم القالب في باسلت",
    migrationPending:
      "اتحفظ، ما عدا الإعدادات دي محتاجة تحديث قاعدة البيانات مرة واحدة قبل ما تظهر على الكروت:",
    shopAddress: "عنوان المحل",
    shopAddressHint:
      "بيظهر على كارت الزبون مع زرار الاتجاهات. سيبه فاضي لو مش عايزه.",
    logoSection: "اللوجو",
    uploadLogo: "رفع صورة اللوجو",
    uploading: "جاري الرفع...",
    logoHint: "PNG أو JPG أو WebP أو SVG — بحد أقصى 2 ميجا",
    logoUrlLabel: "أو حط رابط اللوجو (اختياري)",
    backupPin: "كود الموظف الاحتياطي (اختياري)",
    backupPinPlaceholder: "سيبه فاضي لو مش هتغيره",
    saveShop: "حفظ إعدادات المحل",
    saving: "جاري الحفظ...",
    saved: "تم الحفظ بنجاح",
    saveError: "حصلت مشكلة أثناء الحفظ",
    slugTaken: "كود المحل ده مستخدم بالفعل — اختار كود تاني",
    errSlugFormat: "كود المحل لازم يكون من 3 إلى 40 حرف إنجليزي صغير أو رقم أو -",
    errName: "اسم المحل لازم يكون حرفين على الأقل",
    accountSection: "حساب صاحب المحل",
    currentEmail: "البريد الإلكتروني",
    updateEmail: "تغيير الإيميل",
    emailUpdated: "بعتنا رابط تأكيد — راجع الإيميل القديم والجديد لتأكيد التغيير.",
    errEmail: "اكتب بريد إلكتروني صحيح",
    newPassword: "كلمة السر الجديدة",
    confirmPassword: "تأكيد كلمة السر",
    updatePassword: "تغيير كلمة السر",
    passwordUpdated: "تم تغيير كلمة السر بنجاح",
    errPasswordLen: "كلمة السر لازم تكون 8 حروف على الأقل",
    errPasswordMatch: "كلمتين السر مش متطابقين",
    dangerSection: "منطقة خطر — حذف المحل",
    dangerDesc: (name: string) =>
      `حذف المحل بيمسح كل الأعضاء وسجل الأختام والموظفين والفواتير نهائيًا. اكتب "${name}" للتأكيد.`,
    confirmPlaceholder: "اكتب اسم المحل بالظبط",
    deleteBtn: "حذف المحل نهائيًا",
    deleting: "جاري الحذف...",
    deleteErr: "تعذّر حذف المحل — تأكد من مطابقة الاسم.",
  },
} as const;

export function SettingsForm({
  shop,
  ownerEmail,
  previewQrSvg,
  section = "settings",
}: {
  shop: ShopSettings;
  ownerEmail: string;
  previewQrSvg?: string | null;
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
  const [latitude, setLatitude] = useState(
    shop.latitude === null || shop.latitude === undefined ? "" : String(shop.latitude)
  );
  const [longitude, setLongitude] = useState(
    shop.longitude === null || shop.longitude === undefined ? "" : String(shop.longitude)
  );
  const [radiusMeters, setRadiusMeters] = useState(
    shop.radius_meters === null || shop.radius_meters === undefined
      ? "200"
      : String(shop.radius_meters)
  );
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(false);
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
        data.token_source
          ? `token: ${data.token_source}${data.token_tail ? ` …${data.token_tail}` : ""}`
          : null,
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
          : `${code || "failed"}${data.status ? ` (${data.status})` : ""} [${detail}]`;
      setTestResult({ kind: "error", text });
    } catch {
      setTestResult({ kind: "error", text: "failed" });
    } finally {
      setTestBusy(false);
    }
  }

  // The owner stands in the shop and taps once: no numbers to type.
  function useMyLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError(true);
      return;
    }
    setLocating(true);
    setLocationError(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocating(false);
      },
      () => {
        setLocationError(true);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }
  // Two shapes only. A shop that was ever stored as "both" opens on stamps, and
  // keeps serving whichever card each member already joined.
  const [mode, setMode] = useState<"stamps" | "points">(() =>
    text(shop.loyalty_mode).trim().toLowerCase() === "points" ? "points" : "stamps"
  );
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
  const [stampValue, setStampValue] = useState(
    shop.stamp_value_egp === null || shop.stamp_value_egp === undefined
      ? ""
      : String(shop.stamp_value_egp)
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
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [shopMsg, setShopMsg] = useState<{ ok: boolean; text: string } | null>(null);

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

  async function handleLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/owner/logo", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setLogoError(data.error || t.saveError);
        return;
      }
      setLogoUrl(data.url);
    } catch {
      setLogoError(t.saveError);
    } finally {
      setUploadingLogo(false);
    }
  }

  function updateTier(
    index: number,
    patch: Partial<{ at: string; label: string }>
  ) {
    setTiers((prev) =>
      prev.map((tier, i) => (i === index ? { ...tier, ...patch } : tier))
    );
  }

  async function handleSaveShop(e: React.FormEvent) {
    e.preventDefault();
    setShopMsg(null);
    const cleanName = name.trim();
    const cleanSlug = slug.trim().toLowerCase();

    if (cleanName.length < 2) {
      setShopMsg({ ok: false, text: t.errName });
      return;
    }
    if (!/^[a-z0-9-]{3,40}$/.test(cleanSlug)) {
      setShopMsg({ ok: false, text: t.errSlugFormat });
      return;
    }

    // A row with a count and no text is still the owner's intent: keep it and
    // let the card show the reward name on that rung.
    const cleanTiers = tiers
      .map((tier) => ({ at: Number(tier.at), label: tier.label.trim() }))
      .filter((tier) => Number.isFinite(tier.at) && tier.at > 0)
      .sort((a, b) => a.at - b.at);
    const cleanValue = Number(stampValue);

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
          staff_pin: staffPin.trim(),
          reward_tiers: cleanTiers,
          stamp_value_egp:
            stampValue.trim() !== "" && Number.isFinite(cleanValue) && cleanValue > 0
              ? cleanValue
              : null,
          loyalty_mode: mode,
          egp_per_point:
            egpPerPoint.trim() === "" ? 10 : Number(egpPerPoint),
          points_target:
            pointsTarget.trim() === "" ? 500 : Number(pointsTarget),
          passlet_template_id: templateId.trim(),
          comeback_enabled: comebackEnabled,
          comeback_days: comebackDays.trim() === "" ? 21 : Number(comebackDays),
          comeback_message: comebackMessage.trim(),
          latitude: latitude.trim() === "" ? null : Number(latitude),
          longitude: longitude.trim() === "" ? null : Number(longitude),
          radius_meters:
            radiusMeters.trim() === "" ? 200 : Number(radiusMeters),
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
          text: data.code === "slug_taken" ? t.slugTaken : data.error || t.saveError,
        });
        return;
      }
      setStaffPin("");
      setMigrationPending(Boolean(data.migration_pending));
      setMissingColumns(Array.isArray(data.missing_columns) ? data.missing_columns : []);
      setShopMsg({ ok: true, text: t.saved });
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
      const supabase = createClient();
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
      const supabase = createClient();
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
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] items-start [&>*]:min-w-0">
      {/* Shop Details */}
      <form
        onSubmit={handleSaveShop}
        noValidate
        className="min-w-0 bg-white rounded-[22px] p-6 border border-[#EAE4DC] space-y-4 overflow-hidden"
      >
        <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
          {showPrograms ? t.programsHeading : showMessages ? "" : t.shopSection}
        </h2>

        {showSettings && (<>
        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.shopName}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4]"
          />
        </div>

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.shopSlug}
          </label>
          <input
            type="text"
            dir="ltr"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] font-mono text-[14px]"
          />
          <p className="mt-1 text-[12px] text-[#57534E]">{t.shopSlugHint}</p>
        </div>

        </>)}
        {showPrograms && (<>
        <BrandColorPicker
          value={brandColor}
          onChange={setBrandColor}
          label={t.brandColor}
        />

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.rewardTarget}
          </label>
          <input
            type="number"
            min={2}
            max={20}
            value={rewardTarget}
            onChange={(e) => setRewardTarget(Number(e.target.value))}
            className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
          />
        </div>

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.rewardLabel}
          </label>
          <input
            type="text"
            value={rewardLabel}
            onChange={(e) => setRewardLabel(e.target.value)}
            className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4]"
          />
          <p className="mt-1 text-[12px] text-[#57534E]">{t.rewardLabelHint}</p>
        </div>

        <div className="pt-1 space-y-2">
          <label className="block text-[14px] font-medium">
            {t.ladderSection}
          </label>
          <p className="text-[12px] text-[#57534E]">{t.ladderHint}</p>
          <div className="space-y-2">
            {tiers.map((tier, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={999}
                  dir="ltr"
                  value={tier.at}
                  onChange={(e) => updateTier(i, { at: e.target.value })}
                  placeholder={t.tierAt}
                  aria-label={`${t.tierAt} ${i + 1}`}
                  className="w-[92px] h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums text-[14px]"
                />
                <input
                  type="text"
                  value={tier.label}
                  onChange={(e) => updateTier(i, { label: e.target.value })}
                  placeholder={t.tierLabel}
                  aria-label={`${t.tierLabel} ${i + 1}`}
                  className="flex-1 min-w-0 h-[44px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
                />
              </div>
            ))}
          </div>
          {migrationPending && (
            <p className="text-[12px] font-medium text-amber-700" role="status">
              {t.migrationPending}{" "}
              <code className="font-mono text-[11px]" dir="ltr">
                {missingColumns.filter((c) => c !== "unknown").join(", ") || "—"}
              </code>
            </p>
          )}
        </div>

        <div className="pt-1 space-y-2">
          <label className="block text-[14px] font-medium">
            {t.loyaltySection}
          </label>
          <p className="text-[12px] text-[#57534E]">{t.loyaltyHint}</p>
          <div className="flex flex-wrap gap-2">
            {(["stamps", "points"] as const).map((option) => {
              const active = mode === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMode(option)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-4 rounded-[12px] border text-[14px] font-semibold ${
                    active
                      ? "text-white"
                      : "bg-white text-[#1C1917] border-[#EAE4DC]"
                  }`}
                  style={
                    active
                      ? { backgroundColor: brandColor, borderColor: brandColor }
                      : undefined
                  }
                >
                  {option === "stamps" ? t.modeStamps : t.modePoints}
                </button>
              );
            })}
          </div>
          {mode !== "stamps" && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[13px] font-medium mb-1">
                  {t.egpPerPoint}
                </label>
                <input
                  type="number"
                  min={1}
                  step="1"
                  dir="ltr"
                  value={egpPerPoint}
                  onChange={(e) => setEgpPerPoint(e.target.value)}
                  className="w-full h-[46px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
                />
                <p className="mt-1 text-[12px] text-[#57534E]">
                  {t.egpPerPointHint}
                </p>
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">
                  {t.pointsTarget}
                </label>
                <input
                  type="number"
                  min={10}
                  step="10"
                  dir="ltr"
                  value={pointsTarget}
                  onChange={(e) => setPointsTarget(e.target.value)}
                  className="w-full h-[46px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
                />
                <p className="mt-1 text-[12px] text-[#57534E]">
                  {t.pointsTargetHint}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Stamps are counted in visits, so they need a pound value to become
            money on the card. Points are already money, so this is hidden. */}
        {mode === "stamps" && (
          <div>
            <label className="block text-[14px] font-medium mb-1">
              {t.stampValue}
            </label>
            <input
              type="number"
              min={0}
              step="0.5"
              dir="ltr"
              value={stampValue}
              onChange={(e) => setStampValue(e.target.value)}
              placeholder="0"
              className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
            />
            <p className="mt-1 text-[12px] text-[#57534E]">{t.stampValueHint}</p>
          </div>
        )}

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

        <div className="pt-1 space-y-2">
          <label className="block text-[14px] font-medium">
            {t.locationSection}
          </label>
          <p className="text-[12px] text-[#57534E]">{t.locationHint}</p>
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            className="inline-flex items-center gap-2 h-[42px] px-4 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-semibold text-[#1C1917] hover:border-[#A8532A]/40 disabled:opacity-60"
          >
            <span aria-hidden="true">📍</span>
            {locating ? t.locating : t.useMyLocation}
          </button>
          {locationError && (
            <p className="text-[12px] font-medium text-[#C0362C]" role="alert">
              {t.locationFailed}
            </p>
          )}
          <p className="text-[12px] text-[#57534E]" dir="ltr">
            {latitude && longitude
              ? `${Number(latitude).toFixed(4)}, ${Number(longitude).toFixed(4)} · ${t.locationSaved}`
              : t.locationNotSet}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[12px] text-[#57534E] mb-1">Lat</label>
              <input
                type="number"
                step="0.000001"
                dir="ltr"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="30.044400"
                className="w-full h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#57534E] mb-1">Lng</label>
              <input
                type="number"
                step="0.000001"
                dir="ltr"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="31.235700"
                className="w-full h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] text-[#57534E] mb-1">
              {t.locationRadius}
            </label>
            <input
              type="number"
              min={50}
              max={20000}
              step="50"
              dir="ltr"
              value={radiusMeters}
              onChange={(e) => setRadiusMeters(e.target.value)}
              className="w-full h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
            />
          </div>
        </div>

        </>)}
        {showPrograms && (<>
        <div className="pt-1 space-y-2">
          <label className="block text-[14px] font-medium">
            {t.templateSection}
          </label>
          <p className="text-[12px] text-[#57534E]">{t.templateHint}</p>
          <div>
            <label className="block text-[12px] text-[#57534E] mb-1">
              {t.templateLabel}
            </label>
            <input
              type="text"
              dir="ltr"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              placeholder="tpl_..."
              className="w-full h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px]"
            />
          </div>
        </div>

        </>)}
        {showMessages && (<>
        <div className="pt-1 space-y-2">
          <label className="block text-[14px] font-medium">
            {t.comebackSection}
          </label>
          <p className="text-[12px] text-[#57534E]">{t.comebackHint}</p>
          <label className="inline-flex items-center gap-2.5 cursor-pointer">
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
            <div className="flex gap-2">
              <input
                type="text"
                dir="auto"
                value={testQuery}
                onChange={(e) => setTestQuery(e.target.value)}
                placeholder={t.comebackTestPlaceholder}
                className="flex-1 min-w-0 h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4]"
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

        {/* Logo upload + live preview */}
        </>)}
        {showPrograms && (<>)
        <div className="space-y-2.5 pt-1">
          <label className="block text-[14px] font-medium">{t.logoSection}</label>
          <div className="flex items-center gap-4">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={name}
                className="w-16 h-16 rounded-full object-cover border border-[#EAE4DC] shrink-0"
              />
            ) : (
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-white font-display font-bold text-[22px] shrink-0"
                style={{ backgroundColor: brandColor || "#A8532A" }}
              >
                {name.trim().slice(0, 1) || "S"}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="inline-flex items-center justify-center h-9 px-4 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-semibold text-[#1C1917] hover:border-[#A8532A]/40 cursor-pointer">
                {uploadingLogo ? t.uploading : t.uploadLogo}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => void handleLogoFile(e)}
                  disabled={uploadingLogo}
                  className="sr-only"
                />
              </label>
              <p className="text-[12px] text-[#57534E]">{t.logoHint}</p>
            </div>
          </div>
          {logoError && (
            <p className="text-[12px] text-[#C0362C] font-medium" role="alert">
              {logoError}
            </p>
          )}
          <input
            type="url"
            dir="ltr"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder={t.logoUrlLabel}
            className="w-full h-[44px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px]"
          />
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
            {shopMsg.text}
          </p>
        )}

        <button
          type="submit"
          disabled={saving || uploadingLogo}
          className="w-full h-[52px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[16px] font-semibold transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? t.saving : t.saveShop}
        </button>
      </form>

      <div
        className={`min-w-0 w-full lg:w-[340px] lg:sticky lg:top-6 ${
          showPrograms ? "" : "hidden"
        }`}
      >
        <CardPreview
          qrSvg={previewQrSvg}
          shopName={name}
          logoUrl={logoUrl || null}
          brandColor={brandColor}
          rewardTarget={
            mode === "points" ? Number(pointsTarget) || 500 : rewardTarget
          }
          rewardLabel={rewardLabel}
          rewardTiers={tiers
            .map((tier) => ({ at: Number(tier.at), label: tier.label.trim() }))
            .filter((tier) => Number.isFinite(tier.at) && tier.at > 0)}
          stampValueEgp={
            mode === "points" ? null : Number(stampValue) > 0 ? Number(stampValue) : null
          }
          program={mode}
          points={undefined}
        />
      </div>
      </div>

      {showSettings && (<>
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
            className="h-[42px] px-5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-semibold text-[#1C1917] cursor-pointer disabled:opacity-60"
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
              className="h-[42px] px-5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-semibold text-[#1C1917] cursor-pointer disabled:opacity-60"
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
