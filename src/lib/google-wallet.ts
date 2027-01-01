/**
 * Native Google Wallet Loyalty API integration for Seal.
 *
 * Server-only: reads service account credentials exclusively from environment
 * variables and must never be imported from client components.
 *
 * Feature-flagged behind GOOGLE_WALLET_ENABLED. When the flag is off or any
 * required credential is missing, every exported function returns null/false
 * cleanly without throwing.
 */
import { createHash } from "crypto";
import { SignJWT, importPKCS8 } from "jose";
import { createAdminClient } from "./supabase/server";
import { getSiteUrl } from "./env";
import {
  cardRewardLabel,
  parsePointsTarget,
  parseRungs,
  resolveProgram,
} from "./loyalty";
import {
  cardMessageState,
  detectCardLang,
  rewardReadyWalletMessage,
  toastLine,
} from "./card-messages";
import { walletDesign } from "./wallet-card";
import {
  cleanWhatsappDigits,
  parseNotificationLang,
  parseShopBranches,
  parseShopGrowth,
  parseVipTiers,
  resolveVipTier,
} from "./shop-extras";

const WALLET_API_BASE = "https://walletobjects.googleapis.com/walletobjects/v1";
const OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
const WALLET_SCOPE = "https://www.googleapis.com/auth/wallet_object.issuer";
const FALLBACK_PUBLIC_ORIGIN = "https://seal-eg.vercel.app";
const REQUEST_TIMEOUT_MS = 10_000;

const TOKEN_TTL_BUFFER_MS = 5 * 60 * 1000; // refresh 5 min before expiry
const CLASS_CACHE_TTL_MS = 10 * 60 * 1000;
const SAVE_URL_CACHE_TTL_MS = 60 * 1000;
const GOOGLE_NOTIFY_WINDOW_MS = 24 * 60 * 60 * 1000;
const GOOGLE_NOTIFY_MAX_PER_WINDOW = 3;

export interface GoogleWalletShop {
  id: string;
  name: string;
  slug: string;
  brand_color?: string | null;
  logo_url?: string | null;
  wallet_logo_url?: string | null;
  wallet_bg_color?: string | null;
  wallet_strip_url?: string | null;
  strip_focus_x?: number | null;
  strip_focus_y?: number | null;
  strip_zoom?: number | null;
  reward_target: number;
  reward_label: string;
  reward_tiers?: unknown;
  loyalty_mode?: string | null;
  points_target?: number | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  card_messages?: unknown;
  hours?: string | null;
  location_message?: string | null;
}

export interface GoogleWalletCustomer {
  id: string;
  name: string;
  phone?: string | null;
  stamps: number;
  lifetime_stamps?: number | null;
  points?: number | null;
  program?: string | null;
  card_token: string;
}

interface GoogleWalletConfig {
  issuerId: string;
  saEmail: string;
  privateKeyPem: string;
}

function cleanEnvValue(raw: string | undefined): string {
  if (!raw) return "";
  let v = raw.trim();
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1).trim();
  }
  return v;
}

function getConfig(): GoogleWalletConfig | null {
  const issuerId = cleanEnvValue(process.env.GOOGLE_WALLET_ISSUER_ID);
  const saEmail = cleanEnvValue(process.env.GOOGLE_WALLET_SA_EMAIL);
  const rawKey = cleanEnvValue(process.env.GOOGLE_WALLET_SA_PRIVATE_KEY);
  if (!issuerId || !saEmail || !rawKey) return null;
  const privateKeyPem = rawKey.replace(/\\n/g, "\n");
  return { issuerId, saEmail, privateKeyPem };
}

/**
 * True only when the GOOGLE_WALLET_ENABLED feature flag is explicitly enabled
 * and all required server-side credentials are present.
 */
export function isGoogleWalletEnabled(): boolean {
  const flag = cleanEnvValue(process.env.GOOGLE_WALLET_ENABLED).toLowerCase();
  if (flag !== "true" && flag !== "1") return false;
  return Boolean(getConfig());
}

function getPublicSiteUrl(): string {
  const site = getSiteUrl();
  if (
    site.startsWith("http://localhost") ||
    site.startsWith("http://127.") ||
    !site.startsWith("https://")
  ) {
    return FALLBACK_PUBLIC_ORIGIN;
  }
  return site;
}

function normalizeHexColor(raw: string | null | undefined): string {
  const value = (raw || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(value)) {
    const r = value[1];
    const g = value[2];
    const b = value[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return "#A8532A";
}

function sanitizeWalletIdPart(v: string): string {
  return v.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export function loyaltyClassId(shopId: string): string {
  const cfg = getConfig();
  if (!cfg) throw new Error("Google Wallet is not configured");
  return `${cfg.issuerId}.shop_${sanitizeWalletIdPart(shopId)}`;
}

export function loyaltyObjectId(customerId: string): string {
  const cfg = getConfig();
  if (!cfg) throw new Error("Google Wallet is not configured");
  return `${cfg.issuerId}.cust_${sanitizeWalletIdPart(customerId)}`;
}

function memberCodeFromPhone(phone: string | null | undefined): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length < 8) return "";
  const tail = digits.slice(-8);
  return `${tail.slice(0, 4)} ${tail.slice(4)}`;
}

// --- In-memory caches ---
let cachedAccessToken: { token: string; expiresAt: number } | null = null;
const classCache = new Map<string, number>();
const saveUrlCache = new Map<string, { url: string; expiresAt: number }>();
const notifyMemoryMap = new Map<string, number[]>();
const googlePassMembersCache = new Map<string, { ids: Set<string>; expiresAt: number }>();
const GOOGLE_PASS_MEMBERS_CACHE_TTL_MS = 30_000;

async function getAccessToken(cfg: GoogleWalletConfig): Promise<string> {
  const now = Date.now();
  if (
    cachedAccessToken &&
    cachedAccessToken.expiresAt - TOKEN_TTL_BUFFER_MS > now
  ) {
    return cachedAccessToken.token;
  }

  const key = await importPKCS8(cfg.privateKeyPem, "RS256");
  const assertion = await new SignJWT({ scope: WALLET_SCOPE })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(cfg.saEmail)
    .setAudience(OAUTH_TOKEN_URL)
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(key);

  const res = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) {
    let detail = "";
    try {
      const errBody = (await res.json()) as {
        error?: string;
        error_description?: string;
      };
      detail = errBody.error_description || errBody.error || "";
    } catch {
      // ignore non-JSON body
    }
    throw new Error(
      `Google OAuth token failed (${res.status})${detail ? `: ${detail}` : ""}`
    );
  }

  const data = (await res.json()) as {
    access_token: string;
    expires_in?: number;
  };
  const expiresInMs = Math.max(60, Number(data.expires_in) || 3600) * 1000;
  cachedAccessToken = {
    token: data.access_token,
    expiresAt: now + expiresInMs,
  };
  return data.access_token;
}

async function readGoogleErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: { message?: string } };
    return data?.error?.message || "";
  } catch {
    return "";
  }
}

function logoImageUrlForShop(
  shop: GoogleWalletShop,
  publicOrigin: string
): string {
  const design = walletDesign(shop);
  const rawLogo = (shop.wallet_logo_url || shop.logo_url || "").trim();
  if (rawLogo && rawLogo.startsWith("https://")) {
    const hash = createHash("sha256")
      .update(`${rawLogo}|${design.bg}|circle-v1`)
      .digest("hex")
      .slice(0, 8);
    return `${publicOrigin}/api/wallet/logo/${encodeURIComponent(
      shop.slug
    )}?v=${hash}`;
  }
  return `${publicOrigin}/api/shop-icon/${encodeURIComponent(shop.slug)}/512`;
}

function heroImageUrlForShop(
  shop: GoogleWalletShop,
  publicOrigin: string
): string | null {
  const design = walletDesign(shop);
  if (!design.stripUrl || !design.stripUrl.startsWith("https://")) return null;
  const hash = createHash("sha256")
    .update(
      `${design.stripUrl}|${design.bg}|${design.stripCrop.left}|${design.stripCrop.top}|${design.stripCrop.width}`
    )
    .digest("hex")
    .slice(0, 8);
  return `${publicOrigin}/api/wallet/hero/${encodeURIComponent(
    shop.slug
  )}?v=${hash}`;
}

export async function ensureLoyaltyClass(
  shop: GoogleWalletShop
): Promise<string | null> {
  if (!isGoogleWalletEnabled()) return null;
  const cfg = getConfig()!;
  const classId = `${cfg.issuerId}.shop_${sanitizeWalletIdPart(shop.id)}`;
  const design = walletDesign(shop);
  const color = normalizeHexColor(design.bg);
  const publicOrigin = getPublicSiteUrl();
  const logoUri = logoImageUrlForShop(shop, publicOrigin);
  const heroUri = heroImageUrlForShop(shop, publicOrigin);

  const lang = detectCardLang({
    rewardLabel: shop.reward_label,
    shopName: shop.name,
  });
  const issuerName = shop.name;
  const programName = lang === "ar" ? "كارت الولاء" : "Loyalty Card";
  const langTag = lang === "ar" ? "ar" : "en-US";

  // Valid geofence coordinates (Google Wallet triggers nearby notifications; up to 10 branches).
  const branches = parseShopBranches(shop);
  const locations =
    branches.length > 0
      ? branches.slice(0, 10).map((b) => ({ latitude: b.latitude, longitude: b.longitude }))
      : undefined;

  const growth = parseShopGrowth(shop.card_messages);
  const linkUris: Array<{ uri: string; description: string; id: string }> = [];
  if (growth.googleReviewUrl) {
    linkUris.push({
      uri: growth.googleReviewUrl,
      description:
        lang === "ar" ? "قيّمنا على خرائط جوجل" : "Review us on Google Maps",
      id: "google_review",
    });
  }
  const waDigits = cleanWhatsappDigits(growth.shopPhone);
  if (waDigits) {
    linkUris.push({
      uri: `https://wa.me/${waDigits}`,
      description:
        lang === "ar" ? "تواصل معنا على واتساب" : "Chat on WhatsApp",
      id: "shop_whatsapp",
    });
  }
  if (growth.instagramUrl) {
    linkUris.push({
      uri: growth.instagramUrl,
      description:
        lang === "ar" ? "صفحتنا / إنستجرام" : "Instagram / Website",
      id: "shop_social",
    });
  }
  linkUris.push({
    uri: publicOrigin,
    description: "Powered by Seal",
    id: "seal_home",
  });

  const linksSig = linkUris.map((u) => `${u.id}:${u.uri}`).join(",");
  const locSig = (locations || [])
    .map((l) => `${l.latitude.toFixed(5)},${l.longitude.toFixed(5)}`)
    .join(";");
  const cacheKey = `v4|${classId}|${issuerName}|${programName}|${color}|${logoUri}|${heroUri || ""}|${locSig}|${linksSig}`;
  const cachedUntil = classCache.get(cacheKey);
  if (cachedUntil && cachedUntil > Date.now()) {
    return classId;
  }

  const classTemplateInfo = {
    cardTemplateOverride: {
      cardRowTemplateInfos: [
        {
          twoItems: {
            startItem: {
              firstValue: {
                fields: [{ fieldPath: "object.loyaltyPoints" }],
              },
            },
            endItem: {
              firstValue: {
                fields: [
                  { fieldPath: "object.textModulesData['next_reward']" },
                ],
              },
            },
          },
        },
      ],
    },
  };

  const linksModuleData = {
    uris: linkUris,
  };

  const heroImage = heroUri
    ? {
        sourceUri: { uri: heroUri },
        contentDescription: {
          defaultValue: {
            language: "en-US",
            value: `${shop.name} card banner`,
          },
        },
      }
    : undefined;

  const body = {
    id: classId,
    issuerName,
    programName,
    localizedIssuerName: {
      defaultValue: { language: langTag, value: issuerName },
    },
    localizedProgramName: {
      defaultValue: { language: langTag, value: programName },
      translatedValues: [
        { language: "ar", value: "كارت الولاء" },
        { language: "en-US", value: "Loyalty Card" },
      ],
    },
    hexBackgroundColor: color,
    programLogo: {
      sourceUri: { uri: logoUri },
      contentDescription: {
        defaultValue: { language: "en-US", value: `${shop.name} logo` },
      },
    },
    ...(heroImage ? { heroImage } : {}),
    ...(locations ? { locations } : {}),
    linksModuleData,
    reviewStatus: "UNDER_REVIEW",
    countryCode: "EG",
    classTemplateInfo,
  };

  const token = await getAccessToken(cfg);
  const createRes = await fetch(`${WALLET_API_BASE}/loyaltyClass`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (createRes.status === 409) {
    let needsPatch = true;
    try {
      const getRes = await fetch(
        `${WALLET_API_BASE}/loyaltyClass/${encodeURIComponent(classId)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        }
      );
      if (getRes.ok) {
        const existing = (await getRes.json()) as {
          reviewStatus?: string;
          hexBackgroundColor?: string;
          localizedIssuerName?: { defaultValue?: { value?: string } };
          localizedProgramName?: {
            defaultValue?: { value?: string };
            translatedValues?: Array<{ language?: string; value?: string }>;
          };
          programLogo?: { sourceUri?: { uri?: string } };
          heroImage?: { sourceUri?: { uri?: string } };
          locations?: Array<{ latitude?: number; longitude?: number }>;
          linksModuleData?: {
            uris?: Array<{ id?: string; uri?: string }>;
          };
          classTemplateInfo?: {
            cardTemplateOverride?: {
              cardRowTemplateInfos?: Array<{
                twoItems?: {
                  startItem?: {
                    firstValue?: { fields?: Array<{ fieldPath?: string }> };
                  };
                  endItem?: {
                    firstValue?: { fields?: Array<{ fieldPath?: string }> };
                  };
                };
              }>;
            };
          };
        };
        const existingReviewStatus = String(
          existing.reviewStatus || ""
        ).toLowerCase();
        const sameColor =
          (existing.hexBackgroundColor || "").toUpperCase() === color;
        const sameIssuer =
          existing.localizedIssuerName?.defaultValue?.value === issuerName;
        const sameProgram =
          existing.localizedProgramName?.defaultValue?.value === programName;
        const hasTranslations =
          Array.isArray(existing.localizedProgramName?.translatedValues) &&
          existing.localizedProgramName!.translatedValues!.length >= 2;
        const sameLogo = existing.programLogo?.sourceUri?.uri === logoUri;
        const sameHero =
          (existing.heroImage?.sourceUri?.uri || "") === (heroUri || "");
        const existingLocSig = (existing.locations || [])
          .map((l) => `${Number(l.latitude).toFixed(5)},${Number(l.longitude).toFixed(5)}`)
          .join(";");
        const sameLoc = existingLocSig === locSig;
        const existingLinksSig = (existing.linksModuleData?.uris || [])
          .map((u) => `${u.id || ""}:${u.uri || ""}`)
          .join(",");
        const sameLinks = existingLinksSig === linksSig;
        const rows =
          existing.classTemplateInfo?.cardTemplateOverride
            ?.cardRowTemplateInfos || [];
        const sameTemplate =
          rows.length === 1 &&
          rows[0]?.twoItems?.startItem?.firstValue?.fields?.[0]?.fieldPath ===
            "object.loyaltyPoints" &&
          rows[0]?.twoItems?.endItem?.firstValue?.fields?.[0]?.fieldPath ===
            "object.textModulesData['next_reward']";

        if (
          existingReviewStatus !== "draft" &&
          sameColor &&
          sameIssuer &&
          sameProgram &&
          hasTranslations &&
          sameLogo &&
          sameHero &&
          sameLoc &&
          sameLinks &&
          sameTemplate
        ) {
          needsPatch = false;
        }
      }
    } catch {
      // fall through to PATCH with UNDER_REVIEW
    }

    if (needsPatch) {
      const patchBody: Record<string, unknown> = {
        issuerName: body.issuerName,
        programName: body.programName,
        localizedIssuerName: body.localizedIssuerName,
        localizedProgramName: body.localizedProgramName,
        hexBackgroundColor: body.hexBackgroundColor,
        programLogo: body.programLogo,
        classTemplateInfo: body.classTemplateInfo,
        linksModuleData: body.linksModuleData,
        ...(heroImage ? { heroImage } : {}),
        locations: locations ?? [],
        // Google Wallet rejects PATCH on an APPROVED class unless reviewStatus
        // is explicitly set to UNDER_REVIEW.
        reviewStatus: "UNDER_REVIEW",
      };

      const patchRes = await fetch(
        `${WALLET_API_BASE}/loyaltyClass/${encodeURIComponent(classId)}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(patchBody),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        }
      );
      if (!patchRes.ok) {
        const msg = await readGoogleErrorMessage(patchRes);
        throw new Error(
          `Google Wallet loyaltyClass PATCH failed (${patchRes.status})${
            msg ? `: ${msg}` : ""
          }`
        );
      }
    }
  } else if (!createRes.ok) {
    const msg = await readGoogleErrorMessage(createRes);
    throw new Error(
      `Google Wallet loyaltyClass POST failed (${createRes.status})${
        msg ? `: ${msg}` : ""
      }`
    );
  }

  classCache.set(cacheKey, Date.now() + CLASS_CACHE_TTL_MS);
  return classId;
}

export function buildLoyaltyObject(
  customer: GoogleWalletCustomer,
  shop: GoogleWalletShop
) {
  const cfg = getConfig();
  if (!cfg) throw new Error("Google Wallet is not configured");

  const classId = `${cfg.issuerId}.shop_${sanitizeWalletIdPart(shop.id)}`;
  const objectId = `${cfg.issuerId}.cust_${sanitizeWalletIdPart(customer.id)}`;

  const stamps = Math.max(0, Math.round(Number(customer.stamps) || 0));
  const points = Math.max(0, Math.round(Number(customer.points) || 0));
  const rewardTarget = Math.max(1, Math.round(Number(shop.reward_target) || 8));
  const pointsTarget = parsePointsTarget(shop.points_target);
  const program = resolveProgram(shop.loyalty_mode, customer.program);
  const activeCount = program === "points" ? points : stamps;
  const activeTarget = program === "points" ? pointsTarget : rewardTarget;

  const nextReward =
    cardRewardLabel({
      rewardLabel: shop.reward_label,
      rewardTiers: shop.reward_tiers,
      count: activeCount,
      target: activeTarget,
    }) || shop.reward_label;

  const lang = detectCardLang({
    rewardLabel: nextReward,
    shopName: shop.name,
  });
  const rewardReady = activeCount >= activeTarget;
  const nextRewardBody = rewardReady
    ? lang === "ar"
      ? `${nextReward} — جاهزة للاستلام`
      : `${nextReward} — Ready to claim`
    : nextReward;

  const memberCode = memberCodeFromPhone(customer.phone);
  const cardUrl = `${getSiteUrl()}/c/${customer.card_token}`;

  const pointsLabel =
    lang === "ar"
      ? program === "points"
        ? "نقاط"
        : "أختام"
      : program === "points"
        ? "POINTS"
        : "STAMPS";
  const pointsLabelAr = program === "points" ? "النقاط" : "الأختام";
  const pointsLabelEn = program === "points" ? "POINTS" : "STAMPS";

  const objBranches = parseShopBranches(shop);
  const objLocations =
    objBranches.length > 0
      ? objBranches
          .slice(0, 10)
          .map((b) => ({ latitude: b.latitude, longitude: b.longitude }))
      : undefined;

  const notifLang = parseNotificationLang(shop.card_messages);
  const vipStatus = resolveVipTier(
    parseVipTiers(shop.card_messages, program),
    Math.max(activeCount, Number(customer.lifetime_stamps ?? 0) || 0)
  );
  const textModulesData: Array<{
    id: string;
    header: string;
    localizedHeader: {
      defaultValue: { language: string; value: string };
      translatedValues: Array<{ language: string; value: string }>;
    };
    body: string;
  }> = [
    {
      id: "next_reward",
      header: lang === "ar" ? "المكافأة" : "REWARD",
      localizedHeader: {
        defaultValue: {
          language: lang === "ar" ? "ar" : "en-US",
          value: lang === "ar" ? "المكافأة" : "REWARD",
        },
        translatedValues: [
          { language: "ar", value: "المكافأة" },
          { language: "en-US", value: "REWARD" },
        ],
      },
      body: nextRewardBody,
    },
  ];

  if (vipStatus && vipStatus.level !== "bronze") {
    const tierLabel =
      notifLang === "ar" ? vipStatus.labelAr : vipStatus.labelEn;
    textModulesData.push({
      id: "vip_tier",
      header: "VIP",
      localizedHeader: {
        defaultValue: { language: "en-US", value: "VIP" },
        translatedValues: [
          { language: "ar", value: "مستوى VIP" },
          { language: "en-US", value: "VIP" },
        ],
      },
      body: vipStatus.perk ? `${tierLabel} — ${vipStatus.perk}` : tierLabel,
    });
  }

  return {
    id: objectId,
    classId,
    state: "ACTIVE" as const,
    accountName: customer.name,
    accountId: (customer.phone || "").trim() || customer.id,
    ...(objLocations ? { locations: objLocations } : {}),
    barcode: {
      type: "QR_CODE" as const,
      value: cardUrl,
      ...(memberCode ? { alternateText: memberCode } : {}),
    },
    loyaltyPoints: {
      label: pointsLabel,
      localizedLabel: {
        defaultValue: {
          language: lang === "ar" ? "ar" : "en-US",
          value: pointsLabel,
        },
        translatedValues: [
          { language: "ar", value: pointsLabelAr },
          { language: "en-US", value: pointsLabelEn },
        ],
      },
      balance: {
        // Unicode LRI/PDI isolates prevent Arabic RTL reversal of "3 / 6"
        string: `\u2066${activeCount} / ${activeTarget}\u2069`,
      },
    },
    textModulesData,
  };
}

export async function createGoogleWalletSaveUrl(
  customer: GoogleWalletCustomer,
  shop: GoogleWalletShop
): Promise<string | null> {
  if (!isGoogleWalletEnabled()) return null;
  const cfg = getConfig()!;

  await ensureLoyaltyClass(shop);
  const loyaltyObject = buildLoyaltyObject(customer, shop);

  const design = walletDesign(shop);
  const heroUri = heroImageUrlForShop(shop, getPublicSiteUrl()) || "";
  const rewardText = loyaltyObject.textModulesData[0]?.body || "";
  const locKey = parseShopBranches(shop)
    .map((b) => `${b.latitude.toFixed(5)},${b.longitude.toFixed(5)}`)
    .join(";");
  const cacheKey = `v5|${loyaltyObject.id}|${loyaltyObject.loyaltyPoints.label}|${loyaltyObject.loyaltyPoints.balance.string}|${rewardText}|${design.bg}|${heroUri}|${locKey}|${loyaltyObject.textModulesData.length}`;
  const cached = saveUrlCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  // Upsert the object via REST so Google validates it immediately and
  // subsequent PATCH calls always hit an existing object.
  const token = await getAccessToken(cfg);
  const createObjRes = await fetch(`${WALLET_API_BASE}/loyaltyObject`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(loyaltyObject),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (createObjRes.status === 409) {
    // Use PUT (full replace) instead of PATCH so switching from balance.int to
    // balance.string and dropping legacy text modules succeeds cleanly.
    const putObjRes = await fetch(
      `${WALLET_API_BASE}/loyaltyObject/${encodeURIComponent(loyaltyObject.id)}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(loyaltyObject),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );
    if (!putObjRes.ok) {
      const msg = await readGoogleErrorMessage(putObjRes);
      throw new Error(
        `Google Wallet loyaltyObject PUT failed (${putObjRes.status})${
          msg ? `: ${msg}` : ""
        }`
      );
    }
  } else if (!createObjRes.ok) {
    const msg = await readGoogleErrorMessage(createObjRes);
    throw new Error(
      `Google Wallet loyaltyObject POST failed (${createObjRes.status})${
        msg ? `: ${msg}` : ""
      }`
    );
  }

  const key = await importPKCS8(cfg.privateKeyPem, "RS256");
  const jwt = await new SignJWT({
    iss: cfg.saEmail,
    aud: "google",
    typ: "savetowallet",
    origins: [getSiteUrl()],
    payload: {
      loyaltyObjects: [loyaltyObject],
    },
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuedAt()
    .sign(key);

  const url = `https://pay.google.com/gp/v/save/${jwt}`;
  saveUrlCache.set(cacheKey, {
    url,
    expiresAt: Date.now() + SAVE_URL_CACHE_TTL_MS,
  });
  return url;
}

/**
 * Returns the newly unlocked reward label when an increment crosses a reward
 * milestone or the target, or null for routine stamp/point changes.
 */
export function detectUnlockedReward(params: {
  prevCount: number;
  nextCount: number;
  target: number;
  rewardLabel: string;
  rewardTiers?: unknown;
}): string | null {
  const prev = Math.max(0, Math.round(Number(params.prevCount) || 0));
  const next = Math.max(0, Math.round(Number(params.nextCount) || 0));
  const target = Math.max(1, Math.round(Number(params.target) || 1));
  if (next <= prev) return null;

  const rungs = parseRungs(params.rewardTiers);
  if (prev < target && next >= target) {
    const exact = rungs.find((r) => r.at === target && r.label.trim());
    const top = rungs.length > 0 ? rungs[rungs.length - 1] : null;
    if (exact) return exact.label.trim();
    if (top && top.at >= target && top.label.trim()) return top.label.trim();
    return String(params.rewardLabel || "").trim() || null;
  }

  const crossed = rungs.filter(
    (r) => r.at > 0 && r.at < target && prev < r.at && next >= r.at
  );
  if (crossed.length > 0) {
    const highest = crossed[crossed.length - 1];
    return highest.label.trim() || String(params.rewardLabel || "").trim() || null;
  }

  return null;
}

function memoryNotifyCount(objectId: string): number {
  const now = Date.now();
  return (notifyMemoryMap.get(objectId) || []).filter(
    (at) => now - at < GOOGLE_NOTIFY_WINDOW_MS
  ).length;
}

function rememberNotify(objectId: string): void {
  const now = Date.now();
  const recent = (notifyMemoryMap.get(objectId) || []).filter(
    (at) => now - at < GOOGLE_NOTIFY_WINDOW_MS
  );
  notifyMemoryMap.set(objectId, [...recent, now]);
}

async function nativeGoogleNotifyCount24h(objectId: string): Promise<number> {
  try {
    const admin = createAdminClient();
    const since = new Date(Date.now() - GOOGLE_NOTIFY_WINDOW_MS).toISOString();
    const { count, error } = await admin
      .from("pass_notifications")
      .select("id", { count: "exact", head: true })
      .eq("passlet_pass_id", objectId)
      .eq("platform", "google_native")
      .gte("sent_at", since);
    if (error) return memoryNotifyCount(objectId);
    return count ?? 0;
  } catch {
    return memoryNotifyCount(objectId);
  }
}

async function recordNativeGoogleNotify(objectId: string): Promise<void> {
  rememberNotify(objectId);
  try {
    const admin = createAdminClient();
    await admin
      .from("pass_notifications")
      .insert({ passlet_pass_id: objectId, platform: "google_native" });
  } catch (err) {
    console.warn(
      "[Seal Google Wallet] Could not persist notification count:",
      err instanceof Error ? err.message : String(err)
    );
  }
}

async function sendPlayfulEgyptianNotification(params: {
  cfg: GoogleWalletConfig;
  token: string;
  objectId: string;
  shopName: string;
  body: string;
}): Promise<boolean> {
  const used = await nativeGoogleNotifyCount24h(params.objectId);
  if (used >= GOOGLE_NOTIFY_MAX_PER_WINDOW) {
    console.info(
      `[Seal Google Wallet] Skipping notify for ${params.objectId}: 24h cap (${GOOGLE_NOTIFY_MAX_PER_WINDOW}) reached`
    );
    return false;
  }

  const res = await fetch(
    `${WALLET_API_BASE}/loyaltyObject/${encodeURIComponent(params.objectId)}/addMessage`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          id: `seal_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          header: params.shopName,
          body: params.body,
          messageType: "TEXT_AND_NOTIFY",
        },
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    }
  );

  if (!res.ok) {
    const msg = await readGoogleErrorMessage(res);
    console.error(
      `[Seal Google Wallet] addMessage failed (${res.status}) for ${params.objectId}${
        msg ? `: ${msg}` : ""
      }`
    );
    return false;
  }

  await recordNativeGoogleNotify(params.objectId);
  console.info(
    `[Seal Google Wallet] Notification sent for ${params.objectId} (${used + 1}/${GOOGLE_NOTIFY_MAX_PER_WINDOW} in 24h): "${params.body}"`
  );
  return true;
}

/**
 * Patches the customer's Google Wallet LoyaltyObject with current stamps, points,
 * and next reward. Sends a playful Egyptian Arabic TEXT_AND_NOTIFY message on
 * stamp/point/reward/redeem strictly within Google's 3 notifications / 24h limit.
 */
export async function patchGoogleLoyaltyObject(
  customer: GoogleWalletCustomer,
  shop: GoogleWalletShop,
  options?: { unlockedRewardLabel?: string | null; notify?: "stamp" | "redeem" }
): Promise<{ ok: boolean; status: number; notified: boolean }> {
  if (!isGoogleWalletEnabled()) {
    return { ok: false, status: 0, notified: false };
  }
  const cfg = getConfig()!;
  const loyaltyObject = buildLoyaltyObject(customer, shop);
  const objectId = loyaltyObject.id;

  const updateOnce = async (): Promise<Response> => {
    const token = await getAccessToken(cfg);
    return fetch(
      `${WALLET_API_BASE}/loyaltyObject/${encodeURIComponent(objectId)}`,
      {
        // Use PUT so objects created with balance.int migrate cleanly to balance.string.
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(loyaltyObject),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );
  };

  try {
    let res: Response;
    try {
      res = await updateOnce();
      if (res.status >= 500) {
        res = await updateOnce();
      }
    } catch {
      res = await updateOnce();
    }

    if (res.status === 404) {
      return { ok: false, status: 404, notified: false };
    }

    if (!res.ok) {
      const msg = await readGoogleErrorMessage(res);
      console.error(
        `[Seal Google Wallet] loyaltyObject PATCH failed (${res.status}) for ${objectId}${
          msg ? `: ${msg}` : ""
        }`
      );
      return { ok: false, status: res.status, notified: false };
    }

    let notified = false;
    const unlocked = (options?.unlockedRewardLabel || "").trim();
    const notifyKind = options?.notify;

    if (unlocked || notifyKind) {
      try {
        const program = resolveProgram(shop.loyalty_mode, customer.program);
        const activeCount =
          program === "points"
            ? Math.max(0, Math.round(Number(customer.points) || 0))
            : Math.max(0, Math.round(Number(customer.stamps) || 0));
        const activeTarget =
          program === "points"
            ? parsePointsTarget(shop.points_target)
            : Math.max(1, Math.round(Number(shop.reward_target) || 8));
        const left = Math.max(0, activeTarget - activeCount);
        const seed = Date.now() + activeCount * 31;

        const notifLang = parseNotificationLang(shop.card_messages);
        let body = "";
        if (notifyKind === "redeem") {
          body = toastLine("used", 0, seed, null, program, notifLang);
        } else if (unlocked) {
          body = rewardReadyWalletMessage({
            shopName: shop.name,
            rewardLabel: unlocked,
            lang: notifLang,
          });
        } else {
          const state = cardMessageState(activeCount, activeTarget);
          body = toastLine(state, left, seed, null, program, notifLang);
        }

        const token = await getAccessToken(cfg);
        notified = await sendPlayfulEgyptianNotification({
          cfg,
          token,
          objectId,
          shopName: shop.name,
          body,
        });
      } catch (notifyErr) {
        console.error(
          "[Seal Google Wallet] Notify error:",
          notifyErr instanceof Error ? notifyErr.message : String(notifyErr)
        );
      }
    }

    return { ok: true, status: res.status, notified };
  } catch (err) {
    console.error(
      "[Seal Google Wallet] PATCH error:",
      err instanceof Error ? err.message : String(err)
    );
    return { ok: false, status: 0, notified: false };
  }
}

/**
 * Directly pushes a TEXT_AND_NOTIFY message to a member's native Google Wallet
 * LoyaltyObject (~1-3s direct delivery on Android).
 * Strictly respects Google's 3 notifications / 24h cap per pass.
 * Returns { ok: false, status: 404 } quietly when the member has no native pass.
 */
export async function sendGoogleWalletMessage(params: {
  memberId: string;
  shopName: string;
  body: string;
}): Promise<{ ok: boolean; status: number; skippedCap?: boolean }> {
  if (!isGoogleWalletEnabled()) {
    return { ok: false, status: 0 };
  }
  const cfg = getConfig()!;
  const objectId = `${cfg.issuerId}.cust_${sanitizeWalletIdPart(params.memberId)}`;

  const used = await nativeGoogleNotifyCount24h(objectId);
  if (used >= GOOGLE_NOTIFY_MAX_PER_WINDOW) {
    return { ok: false, status: 429, skippedCap: true };
  }

  try {
    const token = await getAccessToken(cfg);
    const res = await fetch(
      `${WALLET_API_BASE}/loyaltyObject/${encodeURIComponent(objectId)}/addMessage`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: {
            id: `seal_msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            header: params.shopName,
            body: params.body.slice(0, 1000),
            messageType: "TEXT_AND_NOTIFY",
          },
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );

    if (res.status === 404) {
      return { ok: false, status: 404 };
    }
    if (!res.ok) {
      const msg = await readGoogleErrorMessage(res);
      console.error(
        `[Seal Google Wallet] sendGoogleWalletMessage failed (${res.status}) for ${objectId}${
          msg ? `: ${msg}` : ""
        }`
      );
      return { ok: false, status: res.status };
    }

    await recordNativeGoogleNotify(objectId);
    console.info(
      `[Seal Google Wallet] Direct message sent for ${objectId} (${used + 1}/${GOOGLE_NOTIFY_MAX_PER_WINDOW} in 24h)`
    );
    return { ok: true, status: res.status };
  } catch (err) {
    console.error(
      "[Seal Google Wallet] sendGoogleWalletMessage error:",
      err instanceof Error ? err.message : String(err)
    );
    return { ok: false, status: 0 };
  }
}

/**
 * Read-only lookup returning the set of member IDs that currently have an active
 * Google Wallet LoyaltyObject under this shop's class. Cached for 30s per shop.
 * Returns an empty set when Google Wallet is disabled, not configured, or the
 * class has no issued objects yet (404).
 */
export async function getGooglePassMemberIds(shopId: string): Promise<Set<string>> {
  const result = new Set<string>();
  if (!isGoogleWalletEnabled() || !shopId) return result;

  const cached = googlePassMembersCache.get(shopId);
  if (cached && cached.expiresAt > Date.now()) {
    return new Set(cached.ids);
  }

  const cfg = getConfig();
  if (!cfg) return result;

  const classId = `${cfg.issuerId}.shop_${sanitizeWalletIdPart(shopId)}`;
  const prefix = `${cfg.issuerId}.cust_`;

  try {
    const token = await getAccessToken(cfg);
    let pageToken: string | null = null;
    for (let page = 0; page < 5; page += 1) {
      const qs = new URLSearchParams({
        classId,
        maxResults: "1000",
      });
      if (pageToken) qs.set("token", pageToken);
      const res = await fetch(`${WALLET_API_BASE}/loyaltyObject?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (res.status === 404) {
        googlePassMembersCache.set(shopId, {
          ids: new Set(),
          expiresAt: Date.now() + GOOGLE_PASS_MEMBERS_CACHE_TTL_MS,
        });
        return result;
      }
      if (!res.ok) {
        console.warn(
          `[Seal Google Wallet] getGooglePassMemberIds failed (${res.status}) for ${classId}`
        );
        return result;
      }
      const data = (await res.json()) as {
        resources?: Array<{ id?: string; state?: string }>;
        pagination?: { nextPageToken?: string };
      };
      for (const obj of data.resources || []) {
        const state = String(obj.state || "").toUpperCase();
        if (state === "EXPIRED" || state === "INACTIVE") continue;
        const rawId = String(obj.id || "");
        if (rawId.startsWith(prefix)) {
          const memberId = rawId.slice(prefix.length);
          if (memberId) result.add(memberId);
        }
      }
      const next = data.pagination?.nextPageToken;
      if (!next) break;
      pageToken = next;
    }

    googlePassMembersCache.set(shopId, {
      ids: new Set(result),
      expiresAt: Date.now() + GOOGLE_PASS_MEMBERS_CACHE_TTL_MS,
    });
  } catch (err) {
    console.warn(
      "[Seal Google Wallet] getGooglePassMemberIds error:",
      err instanceof Error ? err.message : String(err)
    );
  }

  return result;
}
