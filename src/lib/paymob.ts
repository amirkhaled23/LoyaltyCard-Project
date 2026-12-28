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
  const secret = process.env.PAYMOB_SECRET_KEY || "";
  const publicKey = process.env.PAYMOB_PUBLIC_KEY || "";
  const integrationId = process.env.PAYMOB_INTEGRATION_ID_CARD || "";
  const hmac = process.env.PAYMOB_HMAC_SECRET || "";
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
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(computed, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
