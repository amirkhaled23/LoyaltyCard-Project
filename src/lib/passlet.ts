/**
 * Apple Wallet passes are issued by Passlet, not signed here.
 *
 * There is no Apple Developer certificate, no WWDR intermediate and no .pkpass
 * builder in this repo, and there is no pass-signing library in package.json.
 * This module posts to https://api.passlet.io with PASSLET_API_TOKEN and a
 * template id (the shared PASSLET_TEMPLATE_ID, or a shop's own
 * passlet_template_id) and Passlet returns hosted pass links, including the
 * "Add to Apple Wallet" one.
 *
 * So a pass is a real Apple Wallet pass and the button works, but only while
 * that Passlet account and its template exist. Passlet holds the Apple
 * certificate. The Apple Developer fee is therefore not the blocker for
 * shipping wallet passes; the Passlet plan is. Without the token or a template,
 * walletReadyForShop() returns false and the shop gets no wallet button.
 */
import { createAdminClient } from "@/lib/supabase/server";
import { cardMessageState, detectCardLang, toastLine } from "@/lib/card-messages";
import { sanitizeUrl } from "@/lib/links";
import {
  cardRewardLabel,
  parseMode,
  parsePointsTarget,
  resolveProgram,
  type LoyaltyMode,
  type Program,
} from "@/lib/loyalty";

const PASSLET_BASE_URL = "https://api.passlet.io";
const REQUEST_TIMEOUT_MS = 10_000;

export interface PassletMember {
  id: string;
  name: string;
  stamps: number;
  card_token: string;
  created_at: string;
  passlet_pass_id: string | null;
  passlet_revision: number | null;
  /** Points balance, when this member earns points. Undefined = not read yet. */
  points?: number | null;
  /** The member's own pick in a shop that offers both. */
  program?: Program | null;
}

export interface PassletShop {
  id: string;
  name: string;
  /** Its own Passlet template, when the shop has one. */
  template_id?: string | null;
  slug?: string;
  brand_color?: string;
  logo_url?: string | null;
  reward_target: number;
  reward_label: string;
  /** The shop's reward ladder, so the pass names the same reward as the card. */
  reward_tiers?: unknown;
  /** Stamps or points: the pass counts in the card's own unit. */
  mode?: LoyaltyMode;
  /** What a points reward costs. Only used in points mode. */
  points_target?: number | null;
}

export interface PassletVariables {
  shopName: string;
  memberName: string;
  stampLine: string;
  /** STAMPS / POINTS, for the template's label binding. */
  counterlabel: string;
  /** The whole line with the unit in it, for a template with no label. */
  counterLine: string;
  rewardLine: string;
  cardUrl: string;
  memberSince: string;
  brandColor: string;
  logoUrl: string;
}

export interface PassletPass {
  id: string;
  status: "QUEUED" | "ISSUING" | "ISSUED" | "FAILED" | string;
  revision: number;
  /** The template this pass was issued from. Absent on older responses. */
  templateId?: string | null;
  variables?: Record<string, string>;
  hostedLinks?: {
    apple: string | null;
    google: string | null;
    smart: string | null;
  };
}

export class PassletError extends Error {
  status: number;
  errorCode: string;
  correlationId?: string;

  constructor(
    message: string,
    status: number,
    errorCode: string,
    correlationId?: string
  ) {
    super(message);
    this.name = "PassletError";
    this.status = status;
    this.errorCode = errorCode;
    this.correlationId = correlationId;
  }
}

/**
 * One Passlet account serves the whole product, so the token is the only thing
 * that is global. The template is not: each shop issues its own design from its
 * own template, and the old shared one is kept only as a fallback.
 */
function getPassletConfig(): { token: string } {
  const token = process.env.PASSLET_API_TOKEN;
  if (!token) {
    throw new PassletError(
      "Passlet is not configured",
      500,
      "PASSLET_NOT_CONFIGURED"
    );
  }
  return { token };
}

/** The fallback template, for a shop that has not been given its own. */
function sharedTemplateId(): string | null {
  const value = (process.env.PASSLET_TEMPLATE_ID || "").trim();
  return value || null;
}

/**
 * Which template a shop issues from: the id on the shop, else the one stored on
 * it (read here so a caller that did not select the column still works), else
 * the shared template. Null means this shop has nowhere to issue from yet.
 */
export async function templateIdForShop(
  shopId: string,
  shopTemplateIdValue?: string | null
): Promise<string | null> {
  const own = (shopTemplateIdValue || "").trim();
  if (own) return own;
  const stored = await shopTemplateId(shopId);
  if (stored) return stored;
  return sharedTemplateId();
}

/**
 * True when this shop can hand out a wallet pass right now. Pass the shop's
 * template id when the caller already has the row, so the answer costs no query.
 */
export async function walletReadyForShop(
  shopId: string,
  ownTemplateId?: string | null
): Promise<boolean> {
  if (!isPassletConfigured()) return false;
  return Boolean(await templateIdForShop(shopId, ownTemplateId));
}

/**
 * The template this shop issues from. A shop's own template lets its passes
 * carry their own location; without one we fall back to the shared template.
 * Never throws: a database without the column simply has no per-shop template.
 */
export async function shopTemplateId(shopId: string): Promise<string | null> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("shops")
      .select("passlet_template_id")
      .eq("id", shopId)
      .maybeSingle();
    if (error) return null;
    const value = (data as { passlet_template_id?: string | null } | null)
      ?.passlet_template_id;
    return value && String(value).trim() ? String(value).trim() : null;
  } catch {
    return null;
  }
}

function formatMonthYear(isoDate: string): string {
  // English so the whole pass reads in one language, whatever the shop's own
  // Arabic reward name is.
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
  }).format(new Date(isoDate));
}

/**
 * What the pass counts and in what unit.
 *
 * A shop earns stamps or points, never both, and a member of a shop that offers
 * both earns whichever they picked. The pass has to say the same thing the card
 * says: POINTS 333 / 500 is a points card, STAMPS 3 / 6 is a stamp card, and a
 * stamp count on a points card is simply wrong.
 */
export function passCounter(
  member: PassletMember,
  shop: PassletShop
): { program: Program; count: number; target: number; label: "STAMPS" | "POINTS" } {
  const program: Program = resolveProgram(shop.mode, member.program);
  if (program === "points") {
    const target = parsePointsTarget(shop.points_target);
    const count = Math.max(0, Math.round(Number(member.points ?? 0) || 0));
    return { program, count, target, label: "POINTS" };
  }
  const target = Math.max(1, Math.round(Number(shop.reward_target) || 1));
  // The pass says what the member actually holds, exactly like the web card: a
  // member with 12 stamps of 8 reads 12 / 8, not 8 / 8. Only the shape that
  // draws the stamps stops at a full card, never the number.
  const count = Math.max(0, Math.round(Number(member.stamps ?? 0) || 0));
  return { program, count, target, label: "STAMPS" };
}

export function passVariables(
  member: PassletMember,
  shop: PassletShop
): PassletVariables {
  // The barcode message on the pass is this URL, so it has to be clean: a BOM
  // or stray whitespace here makes every scanned pass unreadable.
  const siteUrl = sanitizeUrl(
    process.env.NEXT_PUBLIC_SITE_URL || "https://stamp-eg.vercel.app"
  ).replace(/\/+$/, "");
  // The pass carries the shop's own colour and logo; when the shop has no logo
  // we fall back to the per-shop icon the app already generates.
  const brandColor = (shop.brand_color || "#A8532A").trim();
  const logoUrl = shop.logo_url
    ? String(shop.logo_url)
    : shop.slug
    ? `${siteUrl}/api/shop-icon/${shop.slug}/512`
    : "";

  const counter = passCounter(member, shop);
  // The isolates keep a bare "0 / 6" from being flipped to "6 / 0" by a wallet
  // laying the field out right-to-left on an Arabic phone, so the current count
  // always comes first.
  const numbers = `\u2066${counter.count} / ${counter.target}\u2069`;

  return {
    shopName: String(shop.name),
    memberName: String(member.name),
    // The template draws this next to its own label, so the value is the
    // numbers alone.
    stampLine: numbers,
    // The template's header label is bound to this variable, so the pass reads
    // STAMPS on a stamp card and POINTS on a points card instead of a fixed
    // "STAMPS" on both. Passlet names it all in lower case and rejects a pass
    // that omits it, so the key is exactly "counterlabel". counterLine carries
    // the same thing as one string, for a template that shows no label at all.
    counterlabel: counter.label,
    counterLine: `\u2066${counter.label} ${counter.count} / ${counter.target}\u2069`,
    // Under the card's REWARD label this is the reward itself, not the
    // progress: stampLine already says how many stamps are left. Use the same
    // ladder resolution as the web card so pass and card never disagree.
    rewardLine:
      cardRewardLabel({
        rewardLabel: shop.reward_label,
        rewardTiers: shop.reward_tiers,
        count: counter.count,
        target: counter.target,
      }) || String(shop.reward_label),
    cardUrl: `${siteUrl}/c/${member.card_token}`,
    // The template already labels this line ("عضو منذ"), so the value is the
    // date alone; otherwise the phrase appears twice.
    memberSince: formatMonthYear(member.created_at),
    brandColor,
    logoUrl,
  };
}

async function passletFetch<T>(
  path: string,
  init: RequestInit & { token: string }
): Promise<T> {
  const { token, ...rest } = init;
  const res = await fetch(`${PASSLET_BASE_URL}${path}`, {
    ...rest,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(rest.headers || {}),
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) {
    let errorCode = `HTTP_${res.status}`;
    let message = `Passlet request failed (${res.status})`;
    let correlationId: string | undefined;
    try {
      const errBody = (await res.json()) as {
        errorCode?: string;
        message?: string;
        correlationId?: string;
      };
      if (errBody.errorCode) errorCode = errBody.errorCode;
      if (errBody.message) message = errBody.message;
      if (errBody.correlationId) correlationId = errBody.correlationId;
    } catch {
      // Ignore JSON parse error
    }
    console.error("[Passlet] Request failed", {
      path,
      status: res.status,
      errorCode,
      correlationId,
      message,
    });
    throw new PassletError(message, res.status, errorCode, correlationId);
  }

  return (await res.json()) as T;
}

export interface PassNotificationResult {
  id: string;
  status: string;
  apple?: { status: string; error: string | null; deviceCount: number | null };
  google?: { status: string; error: string | null };
}

/**
 * What happened to one notification. Apple's deviceCount is the number that
 * matters: 0 means the pass was updated but no phone is registered to hear
 * about it, which is why nothing appears on a lock screen.
 */
export async function getPassNotification(
  passId: string,
  notificationId: string
): Promise<PassNotificationResult | null> {
  if (!isPassletConfigured()) return null;
  const token = process.env.PASSLET_NOTIFICATIONS_TOKEN || getPassletConfig().token;
  try {
    return await passletFetch<PassNotificationResult>(
      `/v1/passes/${encodeURIComponent(passId)}/notifications/${encodeURIComponent(
        notificationId
      )}`,
      { token, method: "GET" }
    );
  } catch {
    // The single-notification route is not always available; the list is.
    try {
      const list = await passletFetch<{ items?: PassNotificationResult[] }>(
        `/v1/passes/${encodeURIComponent(passId)}/notifications`,
        { token, method: "GET" }
      );
      const match = (list.items || []).find((item) => item.id === notificationId);
      return match || (list.items || [])[0] || null;
    } catch {
      return null;
    }
  }
}

/**
 * Push a message to a member's pass: Apple shows it on the lock screen and keeps
 * it on the back of the pass, Google shows it as a notification. Never throws -
 * a nudge that fails must not take a cron run down with it.
 */
export async function sendPassNotification(
  passId: string,
  message: string,
  idempotencyKey: string,
  platforms?: ("apple" | "google")[]
): Promise<{
  ok: boolean;
  status: number;
  errorCode?: string;
  message?: string;
  platforms?: ("apple" | "google")[];
  notification?: PassNotificationResult;
}> {
  if (!isPassletConfigured()) {
    return { ok: false, status: 0, errorCode: "PASSLET_NOT_CONFIGURED" };
  }
  // Notifications need their own scope. A separate token lets a shop add that
  // scope without touching the token that issues passes.
  const token = process.env.PASSLET_NOTIFICATIONS_TOKEN || getPassletConfig().token;
  try {
    const created = await passletFetch<PassNotificationResult>(
      `/v1/passes/${encodeURIComponent(passId)}/notifications`,
      {
        token,
        method: "POST",
        body: JSON.stringify({
          body: message.slice(0, 1000),
          idempotencyKey,
          ...(platforms ? { platforms } : {}),
        }),
      }
    );
    return {
      ok: true,
      status: 200,
      platforms: platforms || ["apple", "google"],
      notification: created,
    };
  } catch (err) {
    if (err instanceof PassletError) {
      // Google allows three notifications per pass per day; Apple has no such
      // limit. When Google says no, the Apple side can still go out.
      if (
        err.status === 429 &&
        (!platforms || platforms.includes("google")) &&
        (!platforms || platforms.includes("apple"))
      ) {
        return sendPassNotification(
          passId,
          message,
          `${idempotencyKey}-apple`,
          ["apple"]
        );
      }
      return {
        ok: false,
        status: err.status,
        errorCode: err.errorCode,
        message: err.message,
        platforms: platforms || ["apple", "google"],
      };
    }
    return { ok: false, status: 0, errorCode: "NETWORK" };
  }
}

export function isPassletConfigured(): boolean {
  return Boolean(process.env.PASSLET_API_TOKEN);
}

/**
 * The hosted Apple / Google links for a member's pass, or nulls when there is
 * no pass yet or Passlet does not answer in time. Never throws: the card must
 * still render when the wallet API is slow or down.
 */
export async function getHostedLinks(
  passId: string | null,
  timeoutMs = 2500
): Promise<{ apple: string | null; google: string | null }> {
  const empty = { apple: null, google: null };
  if (!passId || !isPassletConfigured()) return empty;
  try {
    const pass = await Promise.race([
      getPass(passId),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    if (!pass || pass.status !== "ISSUED" || !pass.hostedLinks) return empty;
    return {
      apple: pass.hostedLinks.apple || null,
      google: pass.hostedLinks.google || null,
    };
  } catch (err) {
    console.error("[Passlet] hosted links lookup failed:", err);
    return empty;
  }
}

export async function getPass(passId: string): Promise<PassletPass> {
  const { token } = getPassletConfig();
  return passletFetch<PassletPass>(`/v1/passes/${encodeURIComponent(passId)}`, {
    method: "GET",
    token,
  });
}

async function createPass(
  member: PassletMember,
  shop: PassletShop,
  externalPassId = `stamp-eg:member:${member.id}`
): Promise<PassletPass> {
  const { token } = getPassletConfig();
  const templateId = await templateIdForShop(shop.id, shop.template_id);
  if (!templateId) {
    // Nothing to design the pass from: say that, instead of sending Passlet a
    // request it will only reject.
    throw new PassletError(
      "This shop has no wallet template yet",
      409,
      "NO_TEMPLATE"
    );
  }
  const variables = passVariables(member, shop);

  const created = await passletFetch<PassletPass>("/v1/passes", {
    method: "POST",
    token,
    body: JSON.stringify({
      externalPassId,
      label: member.name,
      templateId,
      variables,
    }),
  });

  const admin = createAdminClient();
  await admin
    .from("members")
    .update({
      passlet_pass_id: created.id,
      passlet_revision: created.revision,
    })
    .eq("id", member.id);

  member.passlet_pass_id = created.id;
  member.passlet_revision = created.revision;

  return created;
}

/**
 * Replace a pass that was issued from a template the shop no longer uses.
 *
 * Passlet pins a pass to the template it was issued from and offers no way to
 * move it to another one, so a shop that changes template leaves every pass it
 * already handed out on the old design - and, when the old template carried no
 * Google pass, leaves those customers with a Google button that has nowhere to
 * go. Void the old pass, forget it, and issue a fresh one from the shop's
 * current template. The new pass needs a new external id: the old one stays
 * taken by the voided pass.
 */
async function replacePass(
  member: PassletMember,
  shop: PassletShop,
  stale: PassletPass
): Promise<PassletPass> {
  const { token } = getPassletConfig();
  try {
    await passletFetch<unknown>(
      `/v1/passes/${encodeURIComponent(stale.id)}/void`,
      {
        method: "POST",
        token,
        body: JSON.stringify({ reason: "template_changed" }),
      }
    );
  } catch (err) {
    // Already voided or already gone is the outcome we wanted anyway. Anything
    // else is a real failure: do not hand out a second live pass over it.
    if (
      !(err instanceof PassletError) ||
      (err.status !== 409 && err.status !== 404)
    ) {
      throw err;
    }
  }

  const admin = createAdminClient();
  await admin
    .from("members")
    .update({ passlet_pass_id: null, passlet_revision: null })
    .eq("id", member.id);
  member.passlet_pass_id = null;
  member.passlet_revision = null;

  return createPass(
    member,
    shop,
    `stamp-eg:member:${member.id}:${Date.now().toString(36)}`
  );
}

export async function ensurePass(
  member: PassletMember,
  shop: PassletShop
): Promise<PassletPass> {
  if (member.passlet_pass_id) {
    let pass: PassletPass;
    try {
      pass = await getPass(member.passlet_pass_id);
    } catch (err) {
      if (
        err instanceof PassletError &&
        (err.status === 404 || err.errorCode === "PASS_NOT_FOUND")
      ) {
        return createPass(member, shop);
      }
      throw err;
    }
    // The shop moved to another template since this pass was issued: replace it
    // rather than keep serving a design, or a missing wallet, from the old one.
    if (pass.templateId) {
      const wanted = await templateIdForShop(shop.id, shop.template_id);
      if (wanted && pass.templateId !== wanted) {
        return replacePass(member, shop, pass);
      }
    }
    return pass;
  }
  return createPass(member, shop);
}

function variablesDiffer(
  current: Record<string, string> | undefined,
  next: PassletVariables
): boolean {
  if (!current) return true;
  return (
    current.shopName !== next.shopName ||
    current.memberName !== next.memberName ||
    current.stampLine !== next.stampLine ||
    current.counterlabel !== next.counterlabel ||
    current.counterLine !== next.counterLine ||
    current.rewardLine !== next.rewardLine ||
    current.cardUrl !== next.cardUrl ||
    current.memberSince !== next.memberSince ||
    current.brandColor !== next.brandColor ||
    current.logoUrl !== next.logoUrl
  );
}

/**
 * The lock-screen line for a stamp, in the card's own voice and language.
 *
 * The seed is the new count, so each stamp gets a different line and the same
 * stamp never changes its words.
 */
export function stampNotificationBody(
  count: number,
  target: number,
  mode: "stamps" | "points" = "stamps",
  lang: "en" | "ar" = "en"
): string {
  const state = cardMessageState(count, target);
  const left = Math.max(0, target - count);
  return toastLine(state, left, count, null, mode, lang);
}

/**
 * Google accepts three notifications per pass in 24 hours; Apple has no cap.
 *
 * The count is kept in the database so it survives a cold start and is shared
 * by every instance: the in-memory map that used to hold it reset on each
 * deploy and each new lambda, so we fired into Google's 429 over and over. A
 * database without the table falls back to that map, so nothing breaks before
 * the migration runs.
 */
const GOOGLE_WINDOW_MS = 24 * 60 * 60 * 1000;
const GOOGLE_MAX_PER_WINDOW = 3;
const googleSendsByPass = new Map<string, number[]>();

function rememberGoogleSend(passId: string): void {
  const now = Date.now();
  const recent = (googleSendsByPass.get(passId) || []).filter(
    (at) => now - at < GOOGLE_WINDOW_MS
  );
  googleSendsByPass.set(passId, [...recent, now]);
}

function memoryGoogleCount(passId: string): number {
  const now = Date.now();
  return (googleSendsByPass.get(passId) || []).filter(
    (at) => now - at < GOOGLE_WINDOW_MS
  ).length;
}

/** How many Google messages this pass has had in the last 24 hours. */
async function googleSentInWindow(passId: string): Promise<number> {
  try {
    const admin = createAdminClient();
    const since = new Date(Date.now() - GOOGLE_WINDOW_MS).toISOString();
    const { count, error } = await admin
      .from("pass_notifications")
      .select("id", { count: "exact", head: true })
      .eq("passlet_pass_id", passId)
      .eq("platform", "google")
      .gte("sent_at", since);
    if (error) return memoryGoogleCount(passId);
    return count ?? 0;
  } catch {
    return memoryGoogleCount(passId);
  }
}

async function recordGoogleSend(passId: string): Promise<void> {
  // Keep the in-memory copy whatever happens: it is the fallback if the table
  // is missing, and it costs nothing.
  rememberGoogleSend(passId);
  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from("pass_notifications")
      .insert({ passlet_pass_id: passId, platform: "google" });
    if (error) {
      console.warn(
        `[wallet notify] could not record google send, migration pending: ${error.message}`
      );
    }
  } catch (err) {
    console.warn(
      `[wallet notify] could not record google send: ${
        err instanceof Error ? err.message : String(err)
      }`
    );
  }
}

async function postNotification(
  passId: string,
  body: string,
  platforms: ("apple" | "google")[],
  idempotencyKey: string,
  token: string
): Promise<void> {
  await passletFetch(`/v1/passes/${encodeURIComponent(passId)}/notifications`, {
    method: "POST",
    token,
    body: JSON.stringify({ body, platforms, idempotencyKey }),
  });
}

/**
 * Tell the customer their card moved, where the pass lives.
 *
 * Apple gets a line on every stamp, every time: it costs nothing and it is the
 * moment the customer cares about. Google is capped at three messages per pass
 * per day by Google itself, so its messages are saved for the moments that
 * carry meaning - the first stamp, the reward landing, and the reward being
 * taken - rather than burnt on every stamp in the first busy hour.
 *
 * Never throws: a wallet that will not take a notification must not fail the
 * stamp itself. Every send is logged, because until the token carries
 * pass-notifications:read we cannot ask Passlet whether it was delivered.
 */
export async function notifyPassChange(input: {
  passId: string;
  revision: number;
  count: number;
  target: number;
  mode?: "stamps" | "points";
  lang?: "en" | "ar";
  reason: "stamp" | "redeem";
}): Promise<void> {
  const mode = input.mode || "stamps";
  const lang = input.lang || "en";
  const body =
    input.reason === "redeem"
      ? toastLine("used", Math.max(0, input.target - input.count), input.count, null, mode, lang)
      : stampNotificationBody(input.count, input.target, mode, lang);
  const idempotencyKey = `${input.reason}:${input.passId}:${input.revision}`;
  // A stamp is worth a Google message when it is the first one or the one that
  // fills the card. A redeem always is.
  const moment =
    input.reason === "redeem" ||
    input.count === 1 ||
    input.count >= input.target;
  const googleAllowed =
    moment && (await googleSentInWindow(input.passId)) < GOOGLE_MAX_PER_WINDOW;
  const platforms: ("apple" | "google")[] = googleAllowed
    ? ["apple", "google"]
    : ["apple"];

  try {
    const { token } = getPassletConfig();
    await postNotification(input.passId, body, platforms, idempotencyKey, token);
    if (googleAllowed) {
      await recordGoogleSend(input.passId);
    }
    console.log(
      `[wallet notify] sent pass=${input.passId} rev=${input.revision} reason=${input.reason} platforms=${platforms.join("+")} count=${input.count}/${input.target} body="${body}"`
    );
  } catch (err) {
    const status = err instanceof PassletError ? err.status : 0;
    if (googleAllowed && status === 429) {
      // Google's daily cap came back from the API itself: keep Apple's send.
      try {
        const { token } = getPassletConfig();
        await postNotification(input.passId, body, ["apple"], idempotencyKey, token);
        await recordGoogleSend(input.passId);
        console.log(
          `[wallet notify] google capped, apple sent pass=${input.passId} rev=${input.revision} body="${body}"`
        );
        return;
      } catch (retryErr) {
        const message = retryErr instanceof Error ? retryErr.message : String(retryErr);
        console.error(`[wallet notify] apple retry failed pass=${input.passId}: ${message}`);
        return;
      }
    }
    const message = err instanceof Error ? err.message : String(err);
    console.error(
      `[wallet notify] send failed pass=${input.passId} rev=${input.revision} platforms=${platforms.join("+")}: ${message}`
    );
  }
}

/**
 * Fill in what the pass needs to know about the counter, for a caller that only
 * has the member row: the shop's mode and points target, and the member's own
 * points and program. Each read is optional and never throws, so a database
 * without the points columns behaves exactly as it did before.
 */
async function fillCounterContext(
  member: PassletMember,
  shop: PassletShop
): Promise<void> {
  const admin = createAdminClient();
  if (shop.mode === undefined || shop.points_target === undefined) {
    try {
      const { data } = await admin
        .from("shops")
        .select("loyalty_mode, points_target")
        .eq("id", shop.id)
        .maybeSingle();
      const row = data as {
        loyalty_mode?: string | null;
        points_target?: number | null;
      } | null;
      if (row) {
        if (shop.mode === undefined) shop.mode = parseMode(row.loyalty_mode);
        if (shop.points_target === undefined) {
          shop.points_target = row.points_target ?? null;
        }
      }
    } catch {
      // No loyalty_mode column: a stamp shop, as before.
    }
  }
  if (shop.mode === undefined) shop.mode = "stamps";

  if (shop.reward_tiers === undefined) {
    try {
      const { data } = await admin
        .from("shops")
        .select("reward_tiers")
        .eq("id", shop.id)
        .maybeSingle();
      shop.reward_tiers =
        (data as { reward_tiers?: unknown } | null)?.reward_tiers ?? null;
    } catch {
      // No reward_tiers column: fall back to reward_label.
    }
  }

  if (member.points === undefined || member.program === undefined) {
    try {
      const { data } = await admin
        .from("members")
        .select("points, program")
        .eq("id", member.id)
        .maybeSingle();
      const row = data as { points?: number | null; program?: string | null } | null;
      if (row) {
        if (member.points === undefined) member.points = row.points ?? null;
        if (member.program === undefined) {
          member.program =
            String(row.program ?? "").trim().toLowerCase() === "points"
              ? "points"
              : "stamps";
        }
      }
    } catch {
      // No points columns: a stamp member, as before.
    }
  }
}

export async function syncPass(
  member: PassletMember,
  shop: PassletShop,
  options: { notify?: "stamp" | "redeem" } = {}
): Promise<PassletPass> {
  const { token } = getPassletConfig();
  await fillCounterContext(member, shop);
  const pass = await ensurePass(member, shop);
  const nextVars = passVariables(member, shop);
  const counter = passCounter(member, shop);

  if (!variablesDiffer(pass.variables, nextVars)) {
    return pass;
  }

  try {
    const updated = await passletFetch<PassletPass>(
      `/v1/passes/${encodeURIComponent(pass.id)}`,
      {
        method: "PATCH",
        token,
        body: JSON.stringify({ variables: nextVars }),
      }
    );

    const admin = createAdminClient();
    await admin
      .from("members")
      .update({ passlet_revision: updated.revision })
      .eq("id", member.id);

    // A stamp that changed the pass is worth a lock-screen line. Not awaited:
    // the wallet's answer never delays the stamp.
    if (options.notify) {
      const lang = detectCardLang({
        rewardLabel: nextVars.rewardLine,
        shopName: shop.name,
      });
      void notifyPassChange({
        passId: updated.id,
        revision: updated.revision,
        count: counter.count,
        target: counter.target,
        mode: counter.program,
        lang,
        reason: options.notify,
      });
    }

    return updated;
  } catch (err) {
    if (
      err instanceof PassletError &&
      (err.status === 404 || err.errorCode === "PASS_NOT_FOUND")
    ) {
      const admin = createAdminClient();
      await admin
        .from("members")
        .update({ passlet_pass_id: null, passlet_revision: null })
        .eq("id", member.id);
      member.passlet_pass_id = null;
      member.passlet_revision = null;
      return createPass(member, shop);
    }
    throw err;
  }
}
