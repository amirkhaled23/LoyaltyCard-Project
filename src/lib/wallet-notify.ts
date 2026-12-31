/**
 * Unified, low-latency wallet message delivery for Seal.
 *
 * Server-only: sends directly to native Google Wallet (`addMessage` with
 * TEXT_AND_NOTIFY, ~1-3s on Android) whenever enabled and the member has a
 * native loyalty pass, then pushes to Apple Wallet only via Passlet (avoiding
 * duplicate Android pushes and avoiding waiting in Passlet's Google queue).
 * Falls back to Apple+Google Passlet for legacy passes not on native GW.
 */
import {
  isGoogleWalletEnabled,
  sendGoogleWalletMessage,
} from "@/lib/google-wallet";
import {
  isPassletConfigured,
  sendPassNotification,
  type PassNotificationResult,
} from "@/lib/passlet";

export interface DeliverWalletMessageResult {
  ok: boolean;
  status: number;
  googleNative: boolean;
  notification?: PassNotificationResult;
  error?: string | null;
}

/** A network drop or a 5xx is worth one more try; a refusal or a cap is not. */
function isTransient(status: number): boolean {
  return status === 0 || status >= 500;
}

/**
 * One retry, with the same idempotency key so Passlet hands back the same
 * notification instead of pushing a second one. Without it a single dropped
 * connection lost that member's message for good: the cron only logs the first
 * failure and nothing sends it again.
 */
async function sendPassNotificationOnce(
  passId: string,
  message: string,
  idempotencyKey: string,
  platforms: ("apple" | "google")[]
): Promise<Awaited<ReturnType<typeof sendPassNotification>>> {
  const first = await sendPassNotification(passId, message, idempotencyKey, platforms);
  if (first.ok || !isTransient(first.status)) return first;
  await new Promise((resolve) => setTimeout(resolve, 400));
  return sendPassNotification(passId, message, idempotencyKey, platforms);
}

export async function deliverWalletMessage(params: {
  memberId: string;
  passletPassId: string | null;
  shopName: string;
  message: string;
  idempotencyKey: string;
}): Promise<DeliverWalletMessageResult> {
  const gwEnabled = isGoogleWalletEnabled();
  let gwOk = false;
  let gwStatus = 0;

  if (gwEnabled) {
    let gwRes = await sendGoogleWalletMessage({
      memberId: params.memberId,
      shopName: params.shopName,
      body: params.message,
    });
    if (!gwRes.ok && isTransient(gwRes.status)) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      gwRes = await sendGoogleWalletMessage({
        memberId: params.memberId,
        shopName: params.shopName,
        body: params.message,
      });
    }
    gwOk = gwRes.ok;
    gwStatus = gwRes.status;
  }

  // If the member has a Passlet pass, push Apple only when native Google Wallet
  // already succeeded (no duplicate Android alert), otherwise push both.
  if (params.passletPassId && isPassletConfigured()) {
    const platforms: ("apple" | "google")[] = gwOk
      ? ["apple"]
      : gwStatus === 429
        ? ["apple"]
        : ["apple", "google"];
    const pRes = await sendPassNotificationOnce(
      String(params.passletPassId),
      params.message,
      params.idempotencyKey,
      platforms
    );
    return {
      ok: gwOk || pRes.ok,
      status: gwOk ? 200 : pRes.status,
      googleNative: gwOk,
      notification: pRes.notification,
      error:
        gwOk || pRes.ok
          ? null
          : pRes.errorCode || pRes.message || (pRes.status ? `HTTP_${pRes.status}` : null),
    };
  }

  if (gwOk) {
    return { ok: true, status: 200, googleNative: true, error: null };
  }

  if (!params.passletPassId) {
    return {
      ok: false,
      status: gwStatus === 429 ? 429 : 409,
      googleNative: false,
      error: gwStatus === 429 ? "google_daily_cap" : "no_pass",
    };
  }

  return {
    ok: false,
    status: 503,
    googleNative: false,
    error: "passlet_not_configured",
  };
}
