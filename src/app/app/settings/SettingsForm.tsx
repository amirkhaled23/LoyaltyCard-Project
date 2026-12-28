"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n";
import { mapAuthError } from "@/lib/auth-errors";
import { BrandColorPicker } from "@/components/BrandColorPicker";
import { CardPreview } from "@/components/CardPreview";
import { logoRadius, parseLogoShape, type LogoShape } from "@/lib/logo-shape";
import {
  DEFAULT_REWARD_ICON,
  REWARD_ICONS,
  RewardIcon,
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
    tierPoints: "Points",
    stampShape: "Stamp shape",
    stampShapeHint:
      "The shape drawn in every circle: on the card, in the ladder and on the staff screen.",
    tierLabel: "Reward",
    loyaltySection: "How members earn",
    loyaltyHint:
      "Stamps: one tap per visit. Points: the staff type what the customer spent, and it turns into points.",
    modeStamps: "Stamps",
    modePoints: "Points",
    modeBoth: "Both",
    egpPerPoint: "Pounds per point (EGP)",
    egpPerPointHint: "At 10, every 10 EGP spent earns 1 point.",
    modeSwitchTitle: "Switching the card type",
    modeSwitchHint: (count: number, toLabel: string) =>
      `${count} members move to the ${toLabel} card. Their progress is converted by the same ratio the shop already uses, so nobody loses what they earned.`,
    modeSwitchSample: (from: number, to: number, unit: string) =>
      `${from} becomes ${to} ${unit}`,
    modeSwitchCancel: "Cancel",
    modeSwitchConfirm: "Switch and save",
    modeSwitchDone: (count: number) =>
      `${count} members moved to the new card type, and the ladder was converted with them.`,
    pointsTarget: "Points for a reward",
    pointsTargetHint: "How many points a member needs before the reward is theirs.",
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
    shopHours: "Opening hours",
    shopHoursHint:
      "Shown on the customer card under the address. One line per period, for example Sat–Thu 9:00–23:00. Leave blank to hide it.",
    logoSection: "Logo",
    uploadLogo: "Upload logo",
    uploading: "Uploading...",
    logoHint: "PNG, JPG, WebP, or SVG — max 2 MB",
    logoUrlLabel: "Or paste logo URL (optional)",
    backupPin: "Backup shop PIN (optional)",
    backupPinPlaceholder: "Leave blank to keep current",
    saveShop: "Save settings",
    savePrograms: "Save the card",
    saveMessages: "Save the message",
    saving: "Saving...",
    saved: "Saved successfully",
    saveError: "Could not save changes",
    sessionExpired: "Your session ended, so nothing saved. Sign in again and save.",
    slugTaken: "That shop code is already taken — choose another",
    errSlugFormat: "Shop code must be 3–40 lowercase letters, numbers, or dashes",
    errName: "Shop name must be at least 2 characters",
    errRewardLabel:
      "The reward name is what the customer is working towards, it cannot be empty",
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
    tierPoints: "نقاط",
    stampShape: "شكل الختم",
    stampShapeHint:
      "الشكل اللي بيترسم في كل دايرة: على الكارت، في سلم المكافآت، وعلى شاشة الكاشير.",
    tierLabel: "المكافأة",
    loyaltySection: "العميل بيجمع إزاي",
    loyaltyHint:
      "ستامبس: دوسة كل زيارة. نقاط: الموظف بيكتب المبلغ اللي الزبون دفعه ويتحول نقاط.",
    modeStamps: "ستامبس",
    modePoints: "نقاط",
    modeBoth: "الاتنين",
    egpPerPoint: "كام جنيه للنقطة",
    egpPerPointHint: "لو ١٠، كل ١٠ جنيه تبقى نقطة.",
    modeSwitchTitle: "تغيير نوع الكارت",
    modeSwitchHint: (count: number, toLabel: string) =>
      `${count} عميل هينقلوا لكارت ${toLabel}. تقدّمهم بيتحوّل بنفس النسبة اللي المحل شغّال بيها، فمحدش بيخسر اللي كسبه.`,
    modeSwitchSample: (from: number, to: number, unit: string) =>
      `${from} تبقى ${to} ${unit}`,
    modeSwitchCancel: "إلغاء",
    modeSwitchConfirm: "غيّر واحفظ",
    modeSwitchDone: (count: number) =>
      `${count} عميل اتنقلوا لنوع الكارت الجديد، واللادر اتحوّل معاهم.`,
    pointsTarget: "كام نقطة للمكافأة",
    pointsTargetHint: "عدد النقاط اللي الزبون محتاجها قبل ما المكافأة تبقى ليه.",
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
    shopHours: "مواعيد العمل",
    shopHoursHint:
      "بتظهر على كارت الزبون تحت العنوان. سطر لكل فترة، مثلاً السبت–الخميس ٩:٠٠–٢٣:٠٠. سيبه فاضي لو مش عايزه.",
    logoSection: "اللوجو",
    uploadLogo: "رفع صورة اللوجو",
    uploading: "جاري الرفع...",
    logoHint: "PNG أو JPG أو WebP أو SVG — بحد أقصى 2 ميجا",
    logoUrlLabel: "أو حط رابط اللوجو (اختياري)",
    backupPin: "كود الموظف الاحتياطي (اختياري)",
    backupPinPlaceholder: "سيبه فاضي لو مش هتغيره",
    saveShop: "احفظ الإعدادات",
    savePrograms: "احفظ الكارت",
    saveMessages: "احفظ الرسالة",
    saving: "جاري الحفظ...",
    saved: "تم الحفظ بنجاح",
    saveError: "حصلت مشكلة أثناء الحفظ",
    sessionExpired: "الجلسة انتهت فمفيش حاجة اتسجلت. سجل الدخول تاني وجرب الحفظ.",
    slugTaken: "كود المحل ده مستخدم بالفعل — اختار كود تاني",
    errSlugFormat: "كود المحل لازم يكون من 3 إلى 40 حرف إنجليزي صغير أو رقم أو -",
    errName: "اسم المحل لازم يكون حرفين على الأقل",
    errRewardLabel: "اسم المكافأة هو اللي العميل بيشتغل عشانه، مش ينفع يفضل فاضي",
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
  const [shopHours, setShopHours] = useState(text(shop.hours));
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
  // Two shapes only. A shop that was ever stored as "both" opens on stamps, and
  // keeps serving whichever card each member already joined.
  const [mode, setMode] = useState<"stamps" | "points">(() =>
    text(shop.loyalty_mode).trim().toLowerCase() === "points" ? "points" : "stamps"
  );
  // What the shop is stored as right now, so a switch can be recognised.
  const savedMode: "stamps" | "points" =
    text(shop.loyalty_mode).trim().toLowerCase() === "points" ? "points" : "stamps";
  // The switch, once the owner has seen how many members it moves.
  const [modeConfirm, setModeConfirm] = useState<{
    to: "stamps" | "points";
    affected: number;
    sample: { from: number; to: number }[];
  } | null>(null);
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
  const [shapeOpen, setShapeOpen] = useState(false);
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
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [shopMsg, setShopMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // What the form would save right now, as one string. Compared with the
  // snapshot taken at the last save (or at load), it decides whether the page
  // has unsaved changes, which is the whole point of the bar at the bottom.
  const formSnapshot = () =>
    JSON.stringify({
      name,
      slug,
      brandColor,
      logoUrl,
      rewardTarget,
      rewardLabel,
      tiers,
      mode,
      egpPerPoint,
      pointsTarget,
      stampShape,
      logoShape,
      shopAddress,
      shopHours,
      staffPin,
      templateId,
      comebackEnabled,
      comebackDays,
      comebackMessage,
    });
  // Taken once on mount, from the values the form actually opened with, so the
  // bar cannot appear before anything has been touched.
  const [savedSnapshot, setSavedSnapshot] = useState<string>("");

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

  // The logo is cropped to a square before it is saved, so every surface - the
  // card, the join page, the staff screen, the printed QR - shows the same
  // square instead of each one guessing how to fit a rectangle.
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const [cropBusy, setCropBusy] = useState(false);
  const cropImgRef = useRef<HTMLImageElement | null>(null);
  const cropDragRef = useRef<{ x: number; y: number } | null>(null);
  const CROP_SIZE = 260;

  /** Displayed size and top-left of the image inside the crop square. */
  function cropGeometry() {
    const img = cropImgRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) return null;
    const base = CROP_SIZE / Math.min(img.naturalWidth, img.naturalHeight);
    const scale = base * cropZoom;
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    return { scale, w, h, left: (CROP_SIZE - w) / 2 + cropOffset.x, top: (CROP_SIZE - h) / 2 + cropOffset.y };
  }

  async function uploadLogoBlob(blob: Blob, filename: string) {
    const fd = new FormData();
    fd.append("file", new File([blob], filename, { type: blob.type }));
    const res = await fetch("/api/owner/logo", { method: "POST", body: fd });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) throw new Error(data.error || "upload_failed");
    return data.url;
  }

  async function saveCroppedLogo() {
    const img = cropImgRef.current;
    const geo = cropGeometry();
    if (!img || !geo) return;
    setCropBusy(true);
    setLogoError(null);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no_canvas");
      const sx = (CROP_SIZE / 2 - geo.left) / geo.scale;
      const sy = (CROP_SIZE / 2 - geo.top) / geo.scale;
      const side = CROP_SIZE / geo.scale;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, sx, sy, side, side, 0, 0, 512, 512);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) throw new Error("no_blob");
      const url = await uploadLogoBlob(blob, "logo-square.png");
      setLogoUrl(url);
      setCropSrc(null);
    } catch {
      setLogoError(t.saveError);
    } finally {
      setCropBusy(false);
    }
  }

  function closeCrop() {
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    setCropSrc(null);
    setCropZoom(1);
    setCropOffset({ x: 0, y: 0 });
  }

  async function handleLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    // A vector has no pixels to crop: it goes straight up. Everything else is
    // cropped to a square first.
    if (file.type !== "image/svg+xml") {
      setCropZoom(1);
      setCropOffset({ x: 0, y: 0 });
      setCropSrc(URL.createObjectURL(file));
      return;
    }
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
      return;
    }
    // The one field with no check of its own: emptying it used to come back as
    // a generic "check your data" with nothing said about this field.
    if (rewardLabel.trim().length < 2) {
      setShopMsg({ ok: false, text: t.errRewardLabel });
      return;
    }

    // The card type belongs to the shop, so a switch moves every member and the
    // ladder with them. It happens inside this one save: the owner is shown the
    // numbers after it lands, not asked to confirm a second time, because a
    // second step left the form looking saved while nothing had been written.
    const switchingMode = mode !== savedMode;
    let switchPreview: { affected: number; sample: { from: number; to: number }[] } | null =
      null;
    if (switchingMode) {
      try {
        const res = await fetch(
          `/api/owner/mode-preview?shop=${encodeURIComponent(shop.id)}&mode=${mode}`
        );
        const data = (await res.json().catch(() => ({}))) as {
          affected?: number;
          sample?: { from: number; to: number }[];
        };
        if (res.ok) {
          switchPreview = {
            affected: Number(data.affected ?? 0),
            sample: Array.isArray(data.sample) ? data.sample : [],
          };
        }
      } catch {
        // The numbers are a courtesy; the save below still converts.
      }
    }

    // The ladder is converted on the server, from the rungs this shop actually
    // stores, so the preview here and the saved ladder can never disagree.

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
      setSavedSnapshot(formSnapshot());
      setMigrationPending(Boolean(data.migration_pending));
      setMissingColumns(Array.isArray(data.missing_columns) ? data.missing_columns : []);
      setShopMsg({
        ok: true,
        text: switchPreview
          ? `${t.saved} ${t.modeSwitchDone(switchPreview.affected)}`
          : t.saved,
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

  useEffect(() => {
    setSavedSnapshot(formSnapshot());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = savedSnapshot !== "" && formSnapshot() !== savedSnapshot;

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  return (
    <div className="space-y-6 pb-24">
      {cropSrc && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-[420px] bg-white rounded-t-[22px] sm:rounded-[22px] p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-[17px] font-bold text-[#1C1917]">
                {lang === "ar" ? "ظبط اللوجو" : "Frame your logo"}
              </h3>
              <p className="text-[12.5px] text-[#57534E]">
                {lang === "ar"
                  ? "اسحب الصورة وظبط التكبير. المربع ده هو اللي هيتحفظ وهيبان في كل حتة."
                  : "Drag to position and zoom. This square is what gets saved and shown everywhere."}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div
                className="relative overflow-hidden rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC] touch-none select-none shrink-0"
                style={{ width: CROP_SIZE, height: CROP_SIZE }}
                onPointerDown={(e) => {
                  cropDragRef.current = { x: e.clientX - cropOffset.x, y: e.clientY - cropOffset.y };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  const drag = cropDragRef.current;
                  if (!drag) return;
                  setCropOffset({ x: e.clientX - drag.x, y: e.clientY - drag.y });
                }}
                onPointerUp={() => {
                  cropDragRef.current = null;
                }}
                onPointerCancel={() => {
                  cropDragRef.current = null;
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={cropImgRef}
                  src={cropSrc}
                  alt=""
                  draggable={false}
                  onLoad={() => setCropOffset({ x: 0, y: 0 })}
                  style={(() => {
                    const img = cropImgRef.current;
                    if (!img || !img.naturalWidth) return { width: CROP_SIZE, height: CROP_SIZE, objectFit: "cover" as const };
                    const base = CROP_SIZE / Math.min(img.naturalWidth, img.naturalHeight);
                    const scale = base * cropZoom;
                    const w = img.naturalWidth * scale;
                    const h = img.naturalHeight * scale;
                    return {
                      position: "absolute" as const,
                      width: w,
                      height: h,
                      left: (CROP_SIZE - w) / 2 + cropOffset.x,
                      top: (CROP_SIZE - h) / 2 + cropOffset.y,
                      maxWidth: "none",
                    };
                  })()}
                />
              </div>

              {/* How it will look at the top of the card. */}
              <div className="flex-1 space-y-2">
                <div className="rounded-[14px] p-2.5 flex items-center gap-2" style={{ backgroundColor: brandColor }}>
                  <div
                    className="relative w-9 h-9 overflow-hidden bg-white/20 shrink-0"
                    style={{ borderRadius: logoRadius(logoShape, 36) }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cropSrc}
                      alt=""
                      style={(() => {
                        const img = cropImgRef.current;
                        if (!img || !img.naturalWidth) return { width: 36, height: 36, objectFit: "cover" as const };
                        const base = 36 / Math.min(img.naturalWidth, img.naturalHeight);
                        const scale = base * cropZoom;
                        const w = img.naturalWidth * scale;
                        const h = img.naturalHeight * scale;
                        return {
                          position: "absolute" as const,
                          width: w,
                          height: h,
                          left: (36 - w) / 2 + cropOffset.x * (36 / CROP_SIZE),
                          top: (36 - h) / 2 + cropOffset.y * (36 / CROP_SIZE),
                          maxWidth: "none",
                        };
                      })()}
                    />
                  </div>
                  <span className="text-[12px] font-semibold text-white truncate">
                    {name || (lang === "ar" ? "اسم المحل" : "Shop name")}
                  </span>
                </div>
                <p className="text-[11.5px] text-[#57534E]">
                  {lang === "ar" ? "شكلها على الكارت" : "On the card"}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#57534E]">
                {lang === "ar" ? "شكل اللوجو" : "Logo shape"}
              </label>
              <div className="flex gap-2">
                {(["square", "rounded", "circle"] as const).map((option) => {
                  const active = logoShape === option;
                  const label =
                    option === "square"
                      ? lang === "ar" ? "مربع" : "Square"
                      : option === "rounded"
                      ? lang === "ar" ? "مربع بحواف" : "Rounded"
                      : lang === "ar" ? "دايرة" : "Circle";
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setLogoShape(option)}
                      aria-pressed={active}
                      className={`flex-1 h-9 rounded-[10px] border text-[12.5px] font-semibold ${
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
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[12px] font-medium text-[#57534E]">
                {lang === "ar" ? "تكبير" : "Zoom"}
              </label>
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={cropZoom}
                onChange={(e) => setCropZoom(Number(e.target.value))}
                className="w-full accent-[#A8532A]"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={closeCrop}
                className="flex-1 h-11 rounded-[12px] border border-[#EAE4DC] bg-white text-[14px] font-semibold text-[#57534E]"
              >
                {lang === "ar" ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={cropBusy}
                onClick={() => void saveCroppedLogo()}
                className="flex-1 h-11 rounded-[12px] text-white text-[14px] font-semibold disabled:opacity-60"
                style={{ backgroundColor: brandColor }}
              >
                {cropBusy
                  ? lang === "ar" ? "بنحفظ…" : "Saving…"
                  : lang === "ar" ? "استخدم الصورة" : "Use this"}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] items-start [&>*]:min-w-0">
      {/* Shop Details */}
      <form
        id="shop-settings-form"
        onSubmit={handleSaveShop}
        noValidate
        className="min-w-0 bg-white rounded-[22px] p-6 border border-[#EAE4DC] space-y-4 overflow-hidden"
      >
        <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
          {showPrograms ? t.programsHeading : showMessages ? "" : t.shopSection}
        </h2>

        {modeConfirm && (
          <div className="rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] p-4 space-y-2">
            <p className="text-[14px] font-semibold text-[#1C1917]">
              {t.modeSwitchTitle}
            </p>
            <p className="text-[13px] leading-relaxed text-[#57534E]">
              {t.modeSwitchHint(
                modeConfirm.affected,
                modeConfirm.to === "points"
                  ? lang === "ar"
                    ? "النقاط"
                    : "points"
                  : lang === "ar"
                    ? "الأختام"
                    : "stamps"
              )}
            </p>
            {modeConfirm.sample.length > 0 && (
              <p className="text-[12.5px] text-[#57534E]">
                {modeConfirm.sample
                  .map((row) =>
                    t.modeSwitchSample(
                      row.from,
                      row.to,
                      modeConfirm.to === "points"
                        ? lang === "ar"
                          ? "نقطة"
                          : "points"
                        : lang === "ar"
                          ? "ختم"
                          : "stamps"
                    )
                  )
                  .join(" · ")}
              </p>
            )}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModeConfirm(null)}
                className="h-10 px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold text-[#57534E]"
              >
                {t.modeSwitchCancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setModeConfirm(null);
                  void handleSaveShop(
                    { preventDefault() {} } as React.FormEvent,
                    true
                  );
                }}
                className="h-10 px-3 rounded-[10px] bg-[#A8532A] text-white text-[13px] font-semibold"
              >
                {t.modeSwitchConfirm}
              </button>
            </div>
          </div>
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
        {/* Logo upload + live preview */}
        <div className="space-y-2.5 pt-1">
          <label className="block text-[14px] font-medium">{t.logoSection}</label>
          <div className="flex items-center gap-4">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={name}
                className="w-16 h-16 object-cover border border-[#EAE4DC] shrink-0"
                style={{ borderRadius: logoRadius(logoShape, 64) }}
              />
            ) : (
              <div
                className="w-16 h-16 flex items-center justify-center text-white font-display font-bold text-[22px] shrink-0"
                style={{
                  backgroundColor: brandColor || "#A8532A",
                  borderRadius: logoRadius(logoShape, 64),
                }}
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

        <BrandColorPicker
          value={brandColor}
          onChange={setBrandColor}
          label={t.brandColor}
        />

        {/* A stamp card is counted in stamps, so this is the stamps target. On a
            points shop the points target below is the one that counts, and a
            second "stamps" field next to it only confuses. */}
        {mode === "stamps" && (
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
        )}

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
                  placeholder={mode === "points" ? t.tierPoints : t.tierAt}
                  aria-label={`${mode === "points" ? t.tierPoints : t.tierAt} ${i + 1}`}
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
          {/* A stamp card has circles to draw in; a points card has none, so the
              control only exists in stamps mode. */}
          {mode === "stamps" && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShapeOpen((open) => !open)}
              aria-expanded={shapeOpen}
              aria-label={t.stampShape}
              className="w-full h-[44px] px-3.5 rounded-[12px] border bg-[#FBF8F4] flex items-center justify-between gap-2"
              style={{ borderColor: shapeOpen ? brandColor : "#EAE4DC" }}
            >
              <span className="flex items-center gap-2 min-w-0">
                <RewardIcon id={stampShape} size={18} color={brandColor} />
                <span className="text-[14px] text-[#1C1917] truncate">
                  {(() => {
                    const icon = REWARD_ICONS.find((item) => item.id === stampShape);
                    if (!icon) return t.stampShape;
                    return lang === "ar" ? icon.labelAr : icon.label;
                  })()}
                </span>
              </span>
              <span className="text-[11px] text-[#A8A29E]" aria-hidden="true">
                {shapeOpen ? "▲" : "▼"}
              </span>
            </button>
            {shapeOpen && (
              <div className="mt-2 grid grid-cols-7 gap-1.5 rounded-[12px] border border-[#EAE4DC] bg-white p-2">
                {REWARD_ICONS.map((icon) => {
                  const active = stampShape === icon.id;
                  return (
                    <button
                      key={icon.id}
                      type="button"
                      title={lang === "ar" ? icon.labelAr : icon.label}
                      aria-label={lang === "ar" ? icon.labelAr : icon.label}
                      aria-pressed={active}
                      onClick={() => {
                        setStampShape(icon.id);
                        setShapeOpen(false);
                      }}
                      className="h-9 rounded-[8px] border flex items-center justify-center"
                      style={{
                        borderColor: active ? brandColor : "#EAE4DC",
                        backgroundColor: active ? "#FBF8F4" : "#FFFFFF",
                      }}
                    >
                      <RewardIcon
                        id={icon.id}
                        size={16}
                        color={active ? brandColor : "#57534E"}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          )}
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
          {saving
            ? t.saving
            : showPrograms
            ? t.savePrograms
            : showMessages
            ? t.saveMessages
            : t.saveShop}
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
          logoShape={logoShape}
          brandColor={brandColor}
          rewardTarget={
            mode === "points" ? Number(pointsTarget) || 500 : rewardTarget
          }
          rewardLabel={rewardLabel}
          rewardTiers={tiers
            .map((tier) => ({ at: Number(tier.at), label: tier.label.trim() }))
            .filter((tier) => Number.isFinite(tier.at) && tier.at > 0)}
          stampShape={stampShape}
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

      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-40 bg-white border-t border-[#EAE4DC] shadow-[0_-6px_20px_rgba(28,25,23,0.08)]">
          <div className="max-w-[980px] mx-auto px-4 py-3 flex items-center gap-3">
            <p className="flex-1 min-w-0 text-[13px] font-medium text-[#1C1917]">
              {lang === "ar" ? "فيه تغييرات لسه ما اتحفظتش" : "You have unsaved changes"}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-10 px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold text-[#57534E]"
            >
              {lang === "ar" ? "إلغاء" : "Discard"}
            </button>
            <button
              type="submit"
              form="shop-settings-form"
              className="h-10 px-4 rounded-[10px] text-white text-[13px] font-semibold"
              style={{ backgroundColor: brandColor }}
            >
              {saving
                ? lang === "ar" ? "بنحفظ…" : "Saving…"
                : lang === "ar" ? "احفظ" : "Save"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
