/**
 * Native Apple Wallet (.pkpass) generation, PKCS#7 signing, Apple Web Service
 * Protocol helpers, and direct HTTP/2 APNs push notifications for Seal.
 *
 * Server-only: reads Apple Pass Type ID certificate, private key, WWDR G4
 * intermediate certificate, and auth secret exclusively from environment
 * variables. Never import this module from client components.
 *
 * Feature-flagged behind APPLE_WALLET_ENABLED. When disabled or missing any
 * required env var, every exported helper returns null/false cleanly.
 */
import {
  createHash,
  createHmac,
  createPrivateKey,
  timingSafeEqual,
} from "node:crypto";
import * as http2 from "node:http2";
import forge from "node-forge";
import JSZip from "jszip";
import { createAdminClient } from "./supabase/server";
import { getSiteUrl } from "./env";
import {
  cardRewardLabel,
  parsePointsTarget,
  resolveProgram,
} from "./loyalty";
import { renderIconPng } from "./icon-png";
import {
  renderAppleWalletLogos,
  type AppleWalletLogoBundle,
} from "./wallet-logo-render";
import { walletDesign } from "./wallet-card";
import {
  cleanWhatsappDigits,
  parseBusinessCategory,
  parseNotificationLang,
  parseShopBranches,
  parseShopGrowth,
  parseVipTiers,
  resolveVipTier,
} from "./shop-extras";
import {
  nearbyDefaultMessage,
  rewardReadyWalletMessage,
  welcomeWalletMessage,
} from "./card-messages";

const FALLBACK_PUBLIC_ORIGIN = "https://seal-eg.vercel.app";
const APNS_HOST = "https://api.push.apple.com";
const APNS_TIMEOUT_MS = 8_000;
const ASSET_TIMEOUT_MS = 3_500;
const STRIP_TIMEOUT_MS = 4_000;

export interface AppleWalletShop {
  id: string;
  name: string;
  slug: string;
  brand_color?: string | null;
  logo_url?: string | null;
  wallet_logo_url?: string | null;
  wallet_bg_color?: string | null;
  wallet_fg_color?: string | null;
  wallet_label_color?: string | null;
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
  radius_meters?: number | string | null;
  hours?: string | null;
  address?: string | null;
  location_message?: string | null;
  card_messages?: unknown;
}

export interface AppleWalletMember {
  id: string;
  shop_id: string;
  name: string;
  phone?: string | null;
  stamps: number;
  lifetime_stamps?: number | null;
  points?: number | null;
  program?: string | null;
  card_token: string;
  created_at?: string | null;
  last_visit_at?: string | null;
}

interface AppleWalletConfig {
  passTypeId: string;
  teamId: string;
  certPem: string;
  keyPem: string;
  wwdrPem: string;
  authSecret: string;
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

function decodeBase64Env(raw: string | undefined): string {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) return "";
  try {
    return Buffer.from(cleaned, "base64").toString("utf8");
  } catch {
    return "";
  }
}

function getConfig(): AppleWalletConfig | null {
  const passTypeId = cleanEnvValue(process.env.APPLE_WALLET_PASS_TYPE_ID);
  const teamId = cleanEnvValue(process.env.APPLE_WALLET_TEAM_ID);
  const certPem = decodeBase64Env(process.env.APPLE_WALLET_CERT_PEM_BASE64);
  const keyPem = decodeBase64Env(process.env.APPLE_WALLET_KEY_PEM_BASE64);
  const wwdrPem = decodeBase64Env(process.env.APPLE_WALLET_WWDR_PEM_BASE64);
  const authSecret = cleanEnvValue(process.env.APPLE_WALLET_AUTH_SECRET);

  if (
    !passTypeId ||
    !teamId ||
    !certPem.includes("BEGIN CERTIFICATE") ||
    !keyPem.includes("PRIVATE KEY") ||
    !wwdrPem.includes("BEGIN CERTIFICATE") ||
    authSecret.length < 16
  ) {
    return null;
  }

  return { passTypeId, teamId, certPem, keyPem, wwdrPem, authSecret };
}

/**
 * True only when APPLE_WALLET_ENABLED is explicitly enabled and all required
 * server-side certificate/auth environment variables are valid.
 */
export function isAppleWalletEnabled(): boolean {
  const flag = cleanEnvValue(process.env.APPLE_WALLET_ENABLED).toLowerCase();
  if (flag !== "true" && flag !== "1") return false;
  return Boolean(getConfig());
}

/**
 * True only when Apple Wallet is enabled AND push delivery has been verified
 * on a real iOS device (`APPLE_WALLET_VERIFIED=true`). Keeps the unverified
 * Apple option hidden from customers and messaging reach counts until verified.
 */
export function isAppleWalletVerified(): boolean {
  if (!isAppleWalletEnabled()) return false;
  const verified = cleanEnvValue(process.env.APPLE_WALLET_VERIFIED).toLowerCase();
  return verified === "true" || verified === "1";
}

export function getApplePassTypeId(): string | null {
  const cfg = getConfig();
  return cfg ? cfg.passTypeId : null;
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
  return site.replace(/\/+$/, "");
}

function hexToRgbString(hex: string): string {
  const clean = hex.replace("#", "").trim();
  const value = /^[0-9a-fA-F]{6}$/.test(clean) ? clean : "A8532A";
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

function memberCodeFromPhone(phone: string | null | undefined): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length < 8) return "";
  const tail = digits.slice(-8);
  return `${tail.slice(0, 4)} ${tail.slice(4)}`;
}

function isPngBuffer(buf: Buffer): boolean {
  return (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  );
}

/**
 * Deterministic 64-char HMAC-SHA256 authentication token per pass serialNumber.
 * Satisfies Apple's 16-char minimum and avoids storing plain tokens in DB.
 */
export function appleAuthTokenFor(serialNumber: string): string {
  const cfg = getConfig();
  if (!cfg) {
    throw new Error("Apple Wallet is not configured");
  }
  return createHmac("sha256", cfg.authSecret)
    .update(serialNumber, "utf8")
    .digest("hex");
}

/**
 * Constant-time verification of Apple's `Authorization: ApplePass <token>` header.
 */
export function verifyAppleAuthToken(
  serialNumber: string,
  headerValue: string | null
): boolean {
  const cfg = getConfig();
  if (!cfg || !headerValue || !serialNumber) return false;
  const match = headerValue.trim().match(/^ApplePass\s+(.+)$/i);
  if (!match) return false;
  const provided = match[1].trim();
  const expected = createHmac("sha256", cfg.authSecret)
    .update(serialNumber, "utf8")
    .digest("hex");

  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function sha1Hex(data: Buffer): string {
  return createHash("sha1").update(data).digest("hex");
}

function signManifestDetachedDer(
  manifestBuf: Buffer,
  cfg: AppleWalletConfig
): Buffer {
  // Convert PKCS#8 keys (OpenSSL 3.x default) to PKCS#1 so node-forge parses
  // them reliably in all Node/Vercel runtimes.
  const pkcs1KeyPem = createPrivateKey(cfg.keyPem)
    .export({ type: "pkcs1", format: "pem" })
    .toString();

  const signerCert = forge.pki.certificateFromPem(cfg.certPem);
  const wwdrCert = forge.pki.certificateFromPem(cfg.wwdrPem);
  const privateKey = forge.pki.privateKeyFromPem(pkcs1KeyPem);

  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(manifestBuf.toString("binary"), "raw");
  p7.addCertificate(wwdrCert);
  p7.addCertificate(signerCert);
  p7.addSigner({
    key: privateKey,
    certificate: signerCert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      {
        type: forge.pki.oids.contentType,
        value: forge.pki.oids.data,
      },
      {
        type: forge.pki.oids.messageDigest,
      },
      {
        type: forge.pki.oids.signingTime,
        value: new Date().toISOString(),
      },
    ],
  });

  p7.sign({ detached: true });
  const derBytes = forge.asn1.toDer(p7.toAsn1()).getBytes();
  return Buffer.from(derBytes, "binary");
}

const ASSET_CACHE_TTL_MS = 10 * 60 * 1000;
const ASSET_CACHE_MAX_ENTRIES = 100;
const assetCache = new Map<string, { buf: Buffer; expiresAt: number }>();
const logoBundleCache = new Map<
  string,
  { bundle: AppleWalletLogoBundle; expiresAt: number }
>();

function getCachedLogoBundle(cacheKey: string): AppleWalletLogoBundle | null {
  const entry = logoBundleCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    logoBundleCache.delete(cacheKey);
    return null;
  }
  return entry.bundle;
}

function setCachedLogoBundle(
  cacheKey: string,
  bundle: AppleWalletLogoBundle
): void {
  if (logoBundleCache.size >= ASSET_CACHE_MAX_ENTRIES) {
    const oldestKey = logoBundleCache.keys().next().value;
    if (oldestKey) logoBundleCache.delete(oldestKey);
  }
  logoBundleCache.set(cacheKey, {
    bundle,
    expiresAt: Date.now() + ASSET_CACHE_TTL_MS,
  });
}

function getCachedAsset(cacheKey: string): Buffer | null {
  const entry = assetCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    assetCache.delete(cacheKey);
    return null;
  }
  return entry.buf;
}

function setCachedAsset(cacheKey: string, buf: Buffer): void {
  if (assetCache.size >= ASSET_CACHE_MAX_ENTRIES) {
    const oldestKey = assetCache.keys().next().value;
    if (oldestKey) assetCache.delete(oldestKey);
  }
  assetCache.set(cacheKey, { buf, expiresAt: Date.now() + ASSET_CACHE_TTL_MS });
}

async function fetchPngWithTimeout(
  url: string,
  timeoutMs: number,
  cacheKey?: string
): Promise<Buffer | null> {
  if (!url || !url.startsWith("https://")) return null;
  if (cacheKey) {
    const cached = getCachedAsset(cacheKey);
    if (cached) return cached;
  }
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (!isPngBuffer(buf)) return null;
    if (cacheKey) setCachedAsset(cacheKey, buf);
    return buf;
  } catch {
    return null;
  }
}

/**
 * Encodes the low 12 bits of a timestamp as invisible zero-width characters so
 * iOS Wallet always treats a freshly sent message as changed (firing its
 * lock-screen `changeMessage` banner) even when the exact same text is re-sent.
 */
function withInvisibleVersion(text: string, stamp?: string | null): string {
  if (!stamp) return text;
  const ms = Date.parse(stamp);
  if (!Number.isFinite(ms)) return text;
  let bits = Math.abs(Math.floor(ms)) & 0xfff;
  let tag = "";
  for (let i = 0; i < 12; i++) {
    tag += (bits & 1) ? "\u200B" : "\u200C";
    bits >>= 1;
  }
  return `${text}${tag}`;
}

export function buildApplePassJson(params: {
  member: AppleWalletMember;
  shop: AppleWalletShop;
  lastMessage?: string | null;
  lastMessageAt?: string | null;
}): Record<string, unknown> {
  const cfg = getConfig();
  if (!cfg) {
    throw new Error("Apple Wallet is not configured");
  }

  const { member, shop, lastMessage, lastMessageAt } = params;
  const publicOrigin = getPublicSiteUrl();
  const design = walletDesign(shop);

  const program = resolveProgram(shop.loyalty_mode, member.program);
  const count =
    program === "points"
      ? Math.max(0, Math.round(Number(member.points ?? 0) || 0))
      : Math.max(0, Math.round(Number(member.stamps ?? 0) || 0));
  const target =
    program === "points"
      ? parsePointsTarget(shop.points_target)
      : Math.max(1, Math.round(Number(shop.reward_target ?? 8) || 8));

  const counterLabel = program === "points" ? "POINTS" : "STAMPS";
  const rewardLabel =
    cardRewardLabel({
      rewardLabel: shop.reward_label,
      rewardTiers: shop.reward_tiers,
      count,
      target,
    }) || String(shop.reward_label || "Free reward");

  const cardUrl = `${publicOrigin}/c/${member.card_token}`;
  const phoneCode = memberCodeFromPhone(member.phone);
  const growth = parseShopGrowth(shop.card_messages, program);
  const notifLang = parseNotificationLang(shop.card_messages);
  const vipCfg = parseVipTiers(shop.card_messages, program);
  const lifetimeCount = Math.max(count, Number(member.lifetime_stamps ?? 0) || 0);
  const vipStatus = resolveVipTier(vipCfg, lifetimeCount);
  const waDigits = cleanWhatsappDigits(growth.shopPhone);
  const shopAddress = (shop.address || shop.location_message || "").trim();
  const shopHours = (shop.hours || "").trim();

  const rawLatestMessage =
    (lastMessage && lastMessage.trim()) ||
    (count >= target
      ? rewardReadyWalletMessage({
          shopName: shop.name,
          rewardLabel,
          lang: notifLang,
        })
      : welcomeWalletMessage({
          shopName: shop.name,
          lang: notifLang,
        }));

  const backFields: Record<string, unknown>[] = [
    {
      key: "latestMessage",
      label: "LATEST MESSAGE",
      value: withInvisibleVersion(rawLatestMessage, lastMessageAt),
      changeMessage: "%@",
    },
  ];

  if (vipStatus && vipStatus.perk) {
    backFields.push({
      key: "vipPerk",
      label: notifLang === "ar" ? "ميزة الـ VIP" : "VIP PERK",
      value: vipStatus.perk,
    });
  }

  if (growth.googleReviewUrl) {
    backFields.push({
      key: "googleReview",
      label: "RATE US ON GOOGLE",
      value: growth.googleReviewUrl,
    });
  }

  if (growth.referralEnabled && shop.slug) {
    const inviteUrl = `${publicOrigin}/j/${encodeURIComponent(shop.slug)}?ref=${encodeURIComponent(member.card_token)}`;
    backFields.push({
      key: "inviteFriend",
      label: "INVITE A FRIEND",
      value: inviteUrl,
    });
  }

  if (waDigits) {
    backFields.push({
      key: "whatsapp",
      label: "WHATSAPP",
      value: `https://wa.me/${waDigits}`,
    });
  }

  if (growth.instagramUrl) {
    backFields.push({
      key: "instagram",
      label: "INSTAGRAM / WEBSITE",
      value: growth.instagramUrl,
    });
  }

  if (shopAddress) {
    backFields.push({
      key: "address",
      label: "ADDRESS",
      value: shopAddress,
    });
  }

  if (shopHours) {
    backFields.push({
      key: "hours",
      label: "HOURS",
      value: shopHours,
    });
  }

  backFields.push({
    key: "cardUrl",
    label: "DIGITAL CARD",
    value: cardUrl,
  });

  const effectiveBg = vipStatus?.colors?.bg ?? design.bg;
  const effectiveFg = vipStatus?.colors?.fg ?? design.fg;
  const effectiveLabel = vipStatus?.colors?.label ?? design.label;

  const secondaryFields: Record<string, unknown>[] = [
    {
      key: "reward",
      label: "REWARD",
      value: rewardLabel,
    },
    {
      key: "member",
      label: "MEMBER",
      value: member.name || "Member",
    },
  ];
  if (vipStatus && vipStatus.level !== "bronze") {
    secondaryFields.push({
      key: "vip",
      label: "VIP",
      value: notifLang === "ar" ? vipStatus.labelAr : vipStatus.labelEn,
    });
  }

  const passJson: Record<string, unknown> = {
    formatVersion: 1,
    passTypeIdentifier: cfg.passTypeId,
    teamIdentifier: cfg.teamId,
    serialNumber: member.id,
    organizationName: shop.name,
    description: `${shop.name} — Loyalty Card`,
    logoText: shop.name,
    backgroundColor: hexToRgbString(effectiveBg),
    foregroundColor: hexToRgbString(effectiveFg),
    labelColor: hexToRgbString(effectiveLabel),
    webServiceURL: `${publicOrigin}/api/apple-wallet`,
    authenticationToken: appleAuthTokenFor(member.id),
    barcode: {
      format: "PKBarcodeFormatQR",
      message: cardUrl,
      messageEncoding: "iso-8859-1",
      altText: phoneCode || member.name,
    },
    barcodes: [
      {
        format: "PKBarcodeFormatQR",
        message: cardUrl,
        messageEncoding: "iso-8859-1",
        altText: phoneCode || member.name,
      },
    ],
    storeCard: {
      headerFields: [
        {
          key: "balance",
          label: counterLabel,
          value: `\u2066${count} / ${target}\u2069`,
        },
      ],
      secondaryFields,
      backFields,
    },
  };

  const branches = parseShopBranches(shop);
  const category = parseBusinessCategory(shop.card_messages);
  if (branches.length > 0) {
    passJson.maxDistance = Math.max(50, Math.min(1000, branches[0].radiusMeters));
    passJson.locations = branches.slice(0, 10).map((b) => ({
      latitude: b.latitude,
      longitude: b.longitude,
      relevantText:
        b.nearbyMessage ||
        growth.nearbyMessage ||
        nearbyDefaultMessage({
          shopName: shop.name,
          rewardLabel,
          ready: count >= target,
          branchName: branches.length > 1 ? b.name : undefined,
          lang: notifLang,
          category,
        }),
    }));
  }

  return passJson;
}

/**
 * Generates and signs a complete Apple Wallet `.pkpass` archive.
 */
export async function generateApplePass(params: {
  member: AppleWalletMember;
  shop: AppleWalletShop;
  lastMessage?: string | null;
  lastMessageAt?: string | null;
  stripPngBuffer?: Buffer | null;
}): Promise<Buffer> {
  const cfg = getConfig();
  if (!cfg) {
    throw new Error("Apple Wallet is not configured");
  }

  const publicOrigin = getPublicSiteUrl();
  const design = walletDesign(params.shop);
  const program = resolveProgram(params.shop.loyalty_mode, params.member.program);
  const count =
    program === "points"
      ? Math.max(0, Math.round(Number(params.member.points ?? 0) || 0))
      : Math.max(0, Math.round(Number(params.member.stamps ?? 0) || 0));
  const vipStatus = resolveVipTier(
    parseVipTiers(params.shop.card_messages, program),
    Math.max(count, Number(params.member.lifetime_stamps ?? 0) || 0)
  );
  const effectiveBg = vipStatus?.colors?.bg ?? design.bg;
  const passJson = buildApplePassJson(params);
  const passJsonBuf = Buffer.from(JSON.stringify(passJson), "utf8");

  const files = new Map<string, Buffer>();
  files.set("pass.json", passJsonBuf);

  const customLogoUrl = (params.shop.wallet_logo_url || params.shop.logo_url || "").trim();
  const designFingerprint = [
    params.shop.wallet_logo_url || "",
    params.shop.logo_url || "",
    params.shop.wallet_strip_url || "",
    String(params.shop.strip_focus_x ?? ""),
    String(params.shop.strip_focus_y ?? ""),
    String(params.shop.strip_zoom ?? ""),
    effectiveBg,
    params.shop.brand_color || "",
  ].join("|");
  const logoCacheKey = customLogoUrl ? `${customLogoUrl}|${effectiveBg}` : "";
  const designVer = createHash("sha1")
    .update(designFingerprint)
    .digest("hex")
    .slice(0, 8);
  const stripSourceUrl = params.shop.wallet_strip_url
    ? `${publicOrigin}/api/wallet/hero/${encodeURIComponent(params.shop.slug)}?w=750&h=288&v=${designVer}`
    : "";

  const logoBundlePromise: Promise<AppleWalletLogoBundle | null> = customLogoUrl
    ? (() => {
        const cached = getCachedLogoBundle(logoCacheKey);
        if (cached) return Promise.resolve(cached);
        return renderAppleWalletLogos({
          sourceUrl: customLogoUrl,
          cardBg: effectiveBg,
          timeoutMs: ASSET_TIMEOUT_MS,
        }).then((bundle) => {
          if (bundle) setCachedLogoBundle(logoCacheKey, bundle);
          return bundle;
        });
      })()
    : Promise.resolve(null);

  const [logoBundle, fetchedStrip] = await Promise.all([
    logoBundlePromise,
    params.stripPngBuffer && params.stripPngBuffer.length > 0
      ? Promise.resolve(params.stripPngBuffer)
      : stripSourceUrl
        ? fetchPngWithTimeout(
            stripSourceUrl,
            STRIP_TIMEOUT_MS,
            `strip:${stripSourceUrl}:${designFingerprint}`
          )
        : Promise.resolve(null),
  ]);

  if (logoBundle) {
    // Use the shop's real logo inside Apple Wallet notification banners and pass header.
    files.set("icon.png", logoBundle.icon1x);
    files.set("icon@2x.png", logoBundle.icon2x);
    files.set("icon@3x.png", logoBundle.icon3x);
    files.set("logo.png", logoBundle.logo1x);
    files.set("logo@2x.png", logoBundle.logo2x);
    files.set("logo@3x.png", logoBundle.logo3x);
  } else {
    files.set("icon.png", renderIconPng(29, effectiveBg));
    files.set("icon@2x.png", renderIconPng(58, effectiveBg));
    files.set("icon@3x.png", renderIconPng(87, effectiveBg));
    files.set("logo.png", renderIconPng(50, effectiveBg));
    files.set("logo@2x.png", renderIconPng(100, effectiveBg));
    files.set("logo@3x.png", renderIconPng(150, effectiveBg));
  }

  if (fetchedStrip) {
    // Store only strip@2x.png (750x288) instead of duplicating a giant 1x copy:
    // cuts .pkpass download size dramatically so iPhone pass updates land faster.
    files.set("strip@2x.png", fetchedStrip);
  }

  const manifest: Record<string, string> = {};
  for (const [name, buf] of files.entries()) {
    manifest[name] = sha1Hex(buf);
  }
  const manifestBuf = Buffer.from(JSON.stringify(manifest), "utf8");
  const signatureBuf = signManifestDetachedDer(manifestBuf, cfg);

  const zip = new JSZip();
  for (const [name, buf] of files.entries()) {
    zip.file(name, buf);
  }
  zip.file("manifest.json", manifestBuf);
  zip.file("signature", signatureBuf);

  return zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 1 },
  });
}

function sendApnsRequest(
  client: http2.ClientHttp2Session,
  pushToken: string,
  headers: http2.OutgoingHttpHeaders,
  payload: string
): Promise<{ status: number; reason: string | null }> {
  return new Promise((resolve) => {
    let settled = false;
    const done = (status: number, reason: string | null) => {
      if (settled) return;
      settled = true;
      resolve({ status, reason });
    };

    try {
      const req = client.request({
        ":method": "POST",
        ":path": `/3/device/${encodeURIComponent(pushToken)}`,
        ...headers,
      });

      let status = 0;
      let body = "";

      req.setTimeout(APNS_TIMEOUT_MS, () => {
        req.close(http2.constants.NGHTTP2_CANCEL);
        done(0, "timeout");
      });

      req.on("response", (resHeaders) => {
        status = Number(resHeaders[":status"] ?? 0);
      });

      req.setEncoding("utf8");
      req.on("data", (chunk) => {
        body += chunk;
      });

      req.on("end", () => {
        let reason: string | null = null;
        if (body) {
          try {
            const parsed = JSON.parse(body) as { reason?: string };
            reason = parsed.reason ?? null;
          } catch {
            reason = body.slice(0, 120);
          }
        }
        done(status, reason);
      });

      req.on("error", (err) => {
        done(0, err.message);
      });

      req.end(payload);
    } catch (err) {
      done(0, err instanceof Error ? err.message : String(err));
    }
  });
}

async function sendSingleApnsPush(
  client: http2.ClientHttp2Session,
  pushToken: string,
  topic: string
): Promise<{ status: number; reason: string | null }> {
  const fastRes = await sendApnsRequest(
    client,
    pushToken,
    {
      "apns-topic": topic,
      "apns-priority": "10",
      "content-type": "application/json",
    },
    "{}"
  );

  if (
    fastRes.status === 400 &&
    (fastRes.reason === "MissingPushType" ||
      fastRes.reason === "InvalidPushType" ||
      fastRes.reason === "BadPriority")
  ) {
    return sendApnsRequest(
      client,
      pushToken,
      {
        "apns-topic": topic,
        "apns-push-type": "background",
        "apns-priority": "5",
        "content-type": "application/json",
      },
      '{"aps":{}}'
    );
  }

  return fastRes;
}

let cachedApnsClient: http2.ClientHttp2Session | null = null;
let cachedApnsKey = "";

function resetApnsClient(): void {
  const old = cachedApnsClient;
  cachedApnsClient = null;
  cachedApnsKey = "";
  if (old) {
    try {
      old.close();
    } catch {
      // Ignore close errors.
    }
  }
}

function getApnsClient(cfg: AppleWalletConfig): http2.ClientHttp2Session {
  const sessionKey = `${cfg.passTypeId}:${cfg.teamId}`;
  if (
    cachedApnsClient &&
    cachedApnsKey === sessionKey &&
    !cachedApnsClient.closed &&
    !cachedApnsClient.destroyed
  ) {
    return cachedApnsClient;
  }

  resetApnsClient();
  const client = http2.connect(APNS_HOST, {
    cert: cfg.certPem,
    key: cfg.keyPem,
  });
  const clear = () => {
    if (cachedApnsClient === client) {
      cachedApnsClient = null;
      cachedApnsKey = "";
    }
  };
  client.on("error", clear);
  client.on("close", clear);
  client.on("goaway", clear);
  cachedApnsClient = client;
  cachedApnsKey = sessionKey;
  return client;
}

/**
 * Sends silent Apple Wallet update pushes over a persistent HTTP/2 APNs session
 * using the Pass Type ID certificate and key. Reuses the TLS connection across
 * warm serverless invocations so pushes fire in milliseconds instead of waiting
 * on a new mutual-TLS handshake every stamp.
 */
export async function sendApplePassPush(
  pushTokens: string[]
): Promise<{ sent: number; removedTokens: string[]; failed: number }> {
  const cfg = getConfig();
  const uniqueTokens = Array.from(
    new Set(pushTokens.map((t) => t.trim()).filter(Boolean))
  );
  if (!cfg || uniqueTokens.length === 0) {
    return { sent: 0, removedTokens: [], failed: 0 };
  }

  let sent = 0;
  let failed = 0;
  const removedTokens: string[] = [];

  try {
    const client = getApnsClient(cfg);
    const results = await Promise.all(
      uniqueTokens.map(async (token) => {
        const res = await sendSingleApnsPush(client, token, cfg.passTypeId);
        // Retry once on a fresh HTTP/2 session if a cached connection dropped.
        if (res.status === 0) {
          resetApnsClient();
          const freshClient = getApnsClient(cfg);
          return {
            token,
            res: await sendSingleApnsPush(freshClient, token, cfg.passTypeId),
          };
        }
        return { token, res };
      })
    );

    for (const { token, res } of results) {
      if (res.status >= 200 && res.status < 300) {
        sent += 1;
      } else if (
        res.status === 410 ||
        res.reason === "BadDeviceToken" ||
        res.reason === "Unregistered"
      ) {
        removedTokens.push(token);
      } else {
        failed += 1;
        console.warn("[Apple Wallet APNs] Push failed", {
          status: res.status,
          reason: res.reason,
        });
      }
    }
  } catch (err) {
    resetApnsClient();
    failed += uniqueTokens.length - sent - removedTokens.length;
    console.error(
      "[Apple Wallet APNs] Connection error:",
      err instanceof Error ? err.message : String(err)
    );
  }

  return { sent, removedTokens, failed };
}

function normalizeShopRow(raw: Record<string, unknown>): AppleWalletShop {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    slug: String(raw.slug ?? ""),
    brand_color: raw.brand_color ? String(raw.brand_color) : null,
    logo_url: raw.logo_url ? String(raw.logo_url) : null,
    wallet_logo_url: raw.wallet_logo_url ? String(raw.wallet_logo_url) : null,
    wallet_bg_color: raw.wallet_bg_color ? String(raw.wallet_bg_color) : null,
    wallet_fg_color: raw.wallet_fg_color ? String(raw.wallet_fg_color) : null,
    wallet_label_color: raw.wallet_label_color ? String(raw.wallet_label_color) : null,
    wallet_strip_url: raw.wallet_strip_url ? String(raw.wallet_strip_url) : null,
    strip_focus_x: raw.strip_focus_x != null ? Number(raw.strip_focus_x) : null,
    strip_focus_y: raw.strip_focus_y != null ? Number(raw.strip_focus_y) : null,
    strip_zoom: raw.strip_zoom != null ? Number(raw.strip_zoom) : null,
    reward_target: Number(raw.reward_target ?? 8) || 8,
    reward_label: String(raw.reward_label ?? ""),
    reward_tiers: raw.reward_tiers,
    loyalty_mode: raw.loyalty_mode ? String(raw.loyalty_mode) : null,
    points_target: raw.points_target != null ? Number(raw.points_target) : null,
    latitude: raw.latitude != null ? Number(raw.latitude) : null,
    longitude: raw.longitude != null ? Number(raw.longitude) : null,
    radius_meters: raw.radius_meters != null ? Number(raw.radius_meters) : null,
    hours: raw.hours ? String(raw.hours) : null,
    address: raw.address ? String(raw.address) : null,
    location_message: raw.location_message ? String(raw.location_message) : null,
    card_messages: raw.card_messages,
  };
}

export async function loadMemberAndShopForApplePass(query: {
  token?: string;
  memberId?: string;
}): Promise<{
  member: AppleWalletMember;
  shop: AppleWalletShop;
  lastMessage: string | null;
  lastMessageAt: string | null;
  passUpdatedAt: string | null;
} | null> {
  if (!query.token && !query.memberId) return null;
  const admin = createAdminClient();
  let req = admin
    .from("members")
    .select(
      "id, shop_id, name, phone, stamps, lifetime_stamps, points, program, card_token, created_at, last_visit_at, shops!inner(*)"
    );

  if (query.token) {
    req = req.eq("card_token", query.token);
  } else if (query.memberId) {
    req = req.eq("id", query.memberId);
  }

  const stateQuery = query.memberId
    ? (async () => {
        try {
          const res = await admin
            .from("apple_wallet_pass_state")
            .select("last_message, last_message_at, pass_updated_at")
            .eq("member_id", query.memberId!)
            .maybeSingle();
          return res.error ? null : res.data;
        } catch {
          return null;
        }
      })()
    : null;

  const [{ data: row, error }, prefetchedState] = await Promise.all([
    req.maybeSingle(),
    stateQuery ?? Promise.resolve(null),
  ]);
  if (error || !row) return null;

  const shopRaw = (Array.isArray(row.shops) ? row.shops[0] : row.shops) as Record<
    string,
    unknown
  >;

  let lastMessage: string | null = null;
  let lastMessageAt: string | null = null;
  let passUpdatedAt: string | null = row.last_visit_at
    ? String(row.last_visit_at)
    : row.created_at
      ? String(row.created_at)
      : null;

  let stateRow = prefetchedState;
  if (!query.memberId) {
    try {
      const { data, error: stateErr } = await admin
        .from("apple_wallet_pass_state")
        .select("last_message, last_message_at, pass_updated_at")
        .eq("member_id", row.id)
        .maybeSingle();
      if (!stateErr) stateRow = data;
    } catch {
      // Table may not be migrated yet; fail open.
    }
  }

  if (stateRow) {
    if (typeof stateRow.last_message === "string" && stateRow.last_message.trim()) {
      lastMessage = stateRow.last_message.trim();
    }
    if (stateRow.last_message_at) {
      lastMessageAt = String(stateRow.last_message_at);
    }
    if (stateRow.pass_updated_at) {
      passUpdatedAt = String(stateRow.pass_updated_at);
    }
  }

  return {
    member: {
      id: String(row.id),
      shop_id: String(row.shop_id),
      name: String(row.name ?? ""),
      phone: row.phone ? String(row.phone) : null,
      stamps: Number(row.stamps ?? 0) || 0,
      lifetime_stamps: row.lifetime_stamps != null ? Number(row.lifetime_stamps) : 0,
      points: row.points != null ? Number(row.points) : 0,
      program: row.program ? String(row.program) : null,
      card_token: String(row.card_token),
      created_at: row.created_at ? String(row.created_at) : null,
      last_visit_at: row.last_visit_at ? String(row.last_visit_at) : null,
    },
    shop: normalizeShopRow(shopRaw),
    lastMessage,
    lastMessageAt,
    passUpdatedAt,
  };
}

/**
 * Updates pass state (timestamp + optional lock-screen message) and sends
 * direct APNs pushes to all registered Apple Wallet devices for this member.
 */
export async function notifyAppleWalletMember(
  memberId: string,
  opts?: { shopId?: string; message?: string | null }
): Promise<{ ok: boolean; pushed: number; registered: boolean }> {
  if (!isAppleWalletEnabled()) {
    return { ok: false, pushed: 0, registered: false };
  }

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();
  let shopId = opts?.shopId || "";

  const upsertPassState = async (resolvedShopId: string) => {
    if (!resolvedShopId) return;
    try {
      const payload: Record<string, unknown> = {
        member_id: memberId,
        shop_id: resolvedShopId,
        pass_updated_at: nowIso,
      };
      if (typeof opts?.message === "string" && opts.message.trim()) {
        payload.last_message = opts.message.trim().slice(0, 240);
        payload.last_message_at = nowIso;
      }
      await admin
        .from("apple_wallet_pass_state")
        .upsert(payload, { onConflict: "member_id" });
    } catch {
      // Table may not be migrated yet; fail silently.
    }
  };

  const loadPushTokens = async (): Promise<string[]> => {
    try {
      const { data: regs, error } = await admin
        .from("apple_wallet_registrations")
        .select("push_token")
        .eq("serial_number", memberId);
      if (error || !regs || regs.length === 0) return [];
      return regs
        .map((r) => String((r as { push_token?: unknown }).push_token ?? ""))
        .filter(Boolean);
    } catch {
      return [];
    }
  };

  let pushTokens: string[] = [];
  if (shopId) {
    // Run state write and push-token read concurrently to shave one DB round trip.
    const [, tokens] = await Promise.all([
      upsertPassState(shopId),
      loadPushTokens(),
    ]);
    pushTokens = tokens;
  } else {
    try {
      const { data: mRow } = await admin
        .from("members")
        .select("shop_id")
        .eq("id", memberId)
        .maybeSingle();
      if (mRow?.shop_id) shopId = String(mRow.shop_id);
    } catch {
      // Ignore lookup error.
    }
    const [, tokens] = await Promise.all([
      upsertPassState(shopId),
      loadPushTokens(),
    ]);
    pushTokens = tokens;
  }

  if (pushTokens.length === 0) {
    return { ok: false, pushed: 0, registered: false };
  }

  const pushRes = await sendApplePassPush(pushTokens);
  if (pushRes.removedTokens.length > 0) {
    try {
      await admin
        .from("apple_wallet_registrations")
        .delete()
        .in("push_token", pushRes.removedTokens);
    } catch {
      // Ignore cleanup errors.
    }
  }

  return {
    ok: pushRes.sent > 0,
    pushed: pushRes.sent,
    registered: true,
  };
}

/**
 * Marks all registered Apple Wallet passes in a shop as updated and pushes
 * APNs updates so design/reward/location changes land on customers' iPhones.
 */
export async function notifyAppleWalletShop(shopId: string): Promise<void> {
  if (!isAppleWalletEnabled() || !shopId) return;

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  let regs: { member_id?: string | null; serial_number?: string; push_token?: string }[] = [];
  try {
    const { data, error } = await admin
      .from("apple_wallet_registrations")
      .select("member_id, serial_number, push_token")
      .eq("shop_id", shopId);
    if (error || !data || data.length === 0) return;
    regs = data;
  } catch {
    return;
  }

  const memberIds = Array.from(
    new Set(
      regs
        .map((r) => String(r.member_id || r.serial_number || ""))
        .filter(Boolean)
    )
  );
  if (memberIds.length > 0) {
    try {
      await admin.from("apple_wallet_pass_state").upsert(
        memberIds.map((member_id) => ({
          member_id,
          shop_id: shopId,
          pass_updated_at: nowIso,
        })),
        { onConflict: "member_id" }
      );
    } catch {
      // Ignore state update failures.
    }
  }

  const tokens = regs.map((r) => String(r.push_token || "")).filter(Boolean);
  if (tokens.length === 0) return;

  const pushRes = await sendApplePassPush(tokens);
  if (pushRes.removedTokens.length > 0) {
    try {
      await admin
        .from("apple_wallet_registrations")
        .delete()
        .in("push_token", pushRes.removedTokens);
    } catch {
      // Ignore cleanup errors.
    }
  }
}

export async function sendAppleWalletMessage(params: {
  memberId: string;
  shopId?: string;
  message: string;
}): Promise<{ ok: boolean; pushed: number; registered: boolean }> {
  return notifyAppleWalletMember(params.memberId, {
    shopId: params.shopId,
    message: params.message,
  });
}

/**
 * Ultra-fast multiplexed broadcast for Apple Wallet: one registration lookup,
 * one batch pass-state upsert, and one shared HTTP/2 TLS connection to APNs.
 * Returns the set of member IDs that were successfully pushed.
 */
export async function sendAppleWalletBroadcast(params: {
  shopId: string;
  messages: Array<{ memberId: string; message: string }>;
}): Promise<Set<string>> {
  const pushedMemberIds = new Set<string>();
  if (
    !isAppleWalletEnabled() ||
    !params.shopId ||
    params.messages.length === 0
  ) {
    return pushedMemberIds;
  }

  const admin = createAdminClient();
  const messageByMember = new Map<string, string>();
  for (const item of params.messages) {
    if (item.memberId && item.message.trim()) {
      messageByMember.set(item.memberId, item.message.trim().slice(0, 240));
    }
  }
  const memberIds = Array.from(messageByMember.keys());
  if (memberIds.length === 0) return pushedMemberIds;

  let regs: { member_id?: string | null; serial_number?: string; push_token?: string }[] = [];
  try {
    const { data, error } = await admin
      .from("apple_wallet_registrations")
      .select("member_id, serial_number, push_token")
      .eq("shop_id", params.shopId)
      .in("serial_number", memberIds);
    if (error || !data || data.length === 0) return pushedMemberIds;
    regs = data;
  } catch {
    return pushedMemberIds;
  }

  const regMemberIds = Array.from(
    new Set(
      regs
        .map((r) => String(r.member_id || r.serial_number || ""))
        .filter((id) => id && messageByMember.has(id))
    )
  );
  if (regMemberIds.length === 0) return pushedMemberIds;

  const nowIso = new Date().toISOString();
  try {
    await admin.from("apple_wallet_pass_state").upsert(
      regMemberIds.map((member_id) => ({
        member_id,
        shop_id: params.shopId,
        last_message: messageByMember.get(member_id) || "",
        last_message_at: nowIso,
        pass_updated_at: nowIso,
      })),
      { onConflict: "member_id" }
    );
  } catch {
    // Table may not be migrated yet; still attempt APNs push.
  }

  const tokens = regs.map((r) => String(r.push_token || "")).filter(Boolean);
  if (tokens.length === 0) return pushedMemberIds;

  const pushRes = await sendApplePassPush(tokens);
  const removedSet = new Set(pushRes.removedTokens);
  if (pushRes.removedTokens.length > 0) {
    try {
      await admin
        .from("apple_wallet_registrations")
        .delete()
        .in("push_token", pushRes.removedTokens);
    } catch {
      // Ignore cleanup errors.
    }
  }

  if (pushRes.sent > 0) {
    for (const r of regs) {
      const mid = String(r.member_id || r.serial_number || "");
      const tok = String(r.push_token || "");
      if (mid && tok && !removedSet.has(tok)) {
        pushedMemberIds.add(mid);
      }
    }
  }

  return pushedMemberIds;
}

export async function getAppleRegisteredMemberIds(
  shopId: string
): Promise<Set<string>> {
  const result = new Set<string>();
  if (!isAppleWalletEnabled() || !shopId) return result;
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("apple_wallet_registrations")
      .select("member_id, serial_number")
      .eq("shop_id", shopId);
    if (error || !data) return result;
    for (const row of data) {
      const id = String(
        (row as { member_id?: string | null; serial_number?: string }).member_id ||
          (row as { serial_number?: string }).serial_number ||
          ""
      );
      if (id) result.add(id);
    }
  } catch {
    // Table may not be migrated yet.
  }
  return result;
}
