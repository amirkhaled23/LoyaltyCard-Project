import crypto from "node:crypto";

/**
 * Paymob, test mode first. Every value comes from the environment, so the same
 * code runs against the sandbox keys and the live ones with nothing changed but
 * the values.
 *
 *   PAYMOB_SECRET_KEY          secret key, sent as `Authorization: Token ...`
 *   PAYMOB_PUBLIC_KEY          public key, used in the Unified Checkout URL
 *   PAYMOB_INTEGRATION_ID_CARD the card integration id (integer, as a string)
 *   PAYMOB_HMAC_SECRET         used to verify the callback
 *
 * Nothing here runs unless all four are set.
 */
export const PAYMOB_BASE = "https://accept.paymob.com";

export function paymobConfig() {
  const secret = (process.env.PAYMOB_SECRET_KEY || "").trim();
  const publicKey = (process.env.PAYMOB_PUBLIC_KEY || "").trim();
  const integrationId = (process.env.PAYMOB_INTEGRATION_ID_CARD || "").trim();
  const hmac = (process.env.PAYMOB_HMAC_SECRET || "").trim();
  return {
    secret,
    publicKey,
    integrationId,
    hmac,
    configured: Boolean(secret && publicKey && integrationId && hmac),
  };
}

/** The checkout URL the owner is sent to. */
export function checkoutUrl(publicKey: string, clientSecret: string): string {
  return `${PAYMOB_BASE}/unifiedcheckout/?publicKey=${encodeURIComponent(
    publicKey
  )}&clientSecret=${encodeURIComponent(clientSecret)}`;
}

export interface IntentionInput {
  amountCents: number;
  currency?: string;
  reference: string;
  description: string;
  billing: { first_name: string; last_name: string; email: string; phone: string };
  notificationUrl: string;
  redirectionUrl: string;
}

/**
 * Create a payment intention. Returns the client secret the checkout needs, or
 * a reason it could not be made.
 */
export async function createIntention(
  input: IntentionInput
): Promise<{ ok: boolean; clientSecret?: string; error?: string }> {
  const cfg = paymobConfig();
  if (!cfg.configured) return { ok: false, error: "paymob_not_configured" };

  try {
    const res = await fetch(`${PAYMOB_BASE}/v1/intention/`, {
      method: "POST",
      headers: {
        Authorization: `Token ${cfg.secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: input.amountCents,
        currency: input.currency || "EGP",
        payment_methods: [Number(cfg.integrationId)],
        items: [{ name: input.description, amount: input.amountCents, quantity: 1 }],
        billing_data: input.billing,
        special_reference: input.reference,
        notification_url: input.notificationUrl,
        redirection_url: input.redirectionUrl,
      }),
      cache: "no-store",
    });

    const data = (await res.json().catch(() => ({}))) as {
      client_secret?: string;
      detail?: string;
    };
    if (!res.ok || !data.client_secret) {
      console.error("[Paymob] Intention failed:", res.status, data.detail || data);
      return { ok: false, error: data.detail || `paymob_${res.status}` };
    }
    return { ok: true, clientSecret: data.client_secret };
  } catch (err) {
    console.error("[Paymob] Intention threw:", err);
    return { ok: false, error: "paymob_unreachable" };
  }
}

/**
 * The callback HMAC. Paymob signs a fixed list of transaction fields in a fixed
 * order; any change to the payload breaks the signature, which is the only
 * reason a callback can be trusted to mean money.
 */
export function transactionHmac(obj: Record<string, unknown>, hmacSecret: string): string {
  const pick = (path: string): string => {
    const parts = path.split(".");
    let value: unknown = obj;
    for (const part of parts) {
      value = value && typeof value === "object" ? (value as Record<string, unknown>)[part] : undefined;
    }
    if (value === null || value === undefined) return "";
    return String(value);
  };

  const fields = [
    "amount_cents",
    "created_at",
    "currency",
    "error_occured",
    "has_parent_transaction",
    "id",
    "integration_id",
    "is_3d_secure",
    "is_auth",
    "is_capture",
    "is_refunded",
    "is_standalone_payment",
    "is_voided",
    "order.id",
    "owner",
    // Paymob signs this one too, between owner and the card. Without it the
    // concatenation is one value short and every callback fails the check.
    "pending",
    "source_data.pan",
    "source_data.sub_type",
    "source_data.type",
    "success",
  ];

  const concatenated = fields.map(pick).join("");
  return crypto.createHmac("sha512", hmacSecret).update(concatenated).digest("hex");
}

export function hmacMatches(provided: string, computed: string): boolean {
  const a = Buffer.from(provided.trim().toLowerCase(), "utf8");
  const b = Buffer.from(computed.trim().toLowerCase(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * The HMAC on the browser return. Paymob signs the same transaction in flat
 * query form, and sends `order` (not `order_id`) on Accept / Unified Checkout
 * redirects. Support both names so either format verifies cleanly.
 */
export function responseHmac(
  params: URLSearchParams | Record<string, string>,
  hmacSecret: string
): string {
  const get = (key: string): string => {
    const value =
      params instanceof URLSearchParams ? params.get(key) : params[key];
    if (value === null || value === undefined) return "";
    return String(value);
  };

  const fields = [
    "amount_cents",
    "created_at",
    "currency",
    "error_occured",
    "has_parent_transaction",
    "id",
    "integration_id",
    "is_3d_secure",
    "is_auth",
    "is_capture",
    "is_refunded",
    "is_standalone_payment",
    "is_voided",
    "order",
    "owner",
    "pending",
    "source_data.pan",
    "source_data.sub_type",
    "source_data.type",
    "success",
  ];

  const concatenated = fields
    .map((key) => (key === "order" ? get("order") || get("order_id") : get(key)))
    .join("");
  return crypto.createHmac("sha512", hmacSecret).update(concatenated).digest("hex");
}

/**
 * Ask Paymob what a transaction actually was, server to server. Only used when
 * the return carries no signature to check: the answer here is Paymob's own,
 * so it can be trusted where the query string cannot. Needs PAYMOB_API_KEY,
 * the older key from the same dashboard page; without it this returns null and
 * the caller refuses to mark anything.
 */
export async function inquireTransaction(
  transactionId: string
): Promise<{ ok: boolean; success?: boolean; amountCents?: number; currency?: string; specialReference?: string } | null> {
  const apiKey = process.env.PAYMOB_API_KEY || "";
  if (!apiKey || !transactionId) return null;

  try {
    const authRes = await fetch(`${PAYMOB_BASE}/api/auth/tokens`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: apiKey }),
      cache: "no-store",
    });
    const auth = (await authRes.json().catch(() => ({}))) as { token?: string };
    if (!authRes.ok || !auth.token) return null;

    const res = await fetch(
      `${PAYMOB_BASE}/api/acceptance/transactions/${encodeURIComponent(transactionId)}`,
      { headers: { Authorization: `Bearer ${auth.token}` }, cache: "no-store" }
    );
    const data = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      amount_cents?: number;
      currency?: string;
      order?: { special_reference?: string };
      special_reference?: string;
    };
    if (!res.ok) return null;
    return {
      ok: true,
      success: data.success === true,
      amountCents: Number(data.amount_cents ?? 0),
      currency: data.currency,
      specialReference:
        data.order?.special_reference || data.special_reference || undefined,
    };
  } catch {
    return null;
  }
}
