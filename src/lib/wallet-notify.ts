/**
 * Unified, low-latency wallet message delivery for Seal.
 *
 * Server-only: sends directly to native Google Wallet (`addMessage` with
 * TEXT_AND_NOTIFY, ~1-3s on Android) and native Apple Wallet (direct HTTP/2
 * APNs push + back-field `changeMessage`) whenever enabled, with one retry on
 * transient failures. Falls back to Passlet only for legacy passes not already
 * delivered natively.
 */
import {
  isGoogleWalletEnabled,
  sendGoogleWalletMessage,
} from "@/lib/google-wallet";
import {
  isAppleWalletEnabled,
  sendAppleWalletMessage,
} from "@/lib/apple-wallet";
import {
  isPassletConfigured,
  sendPassNotification,
  type PassNotificationResult,
} from "@/lib/passlet";

export interface DeliverWalletMessageResult {
  ok: boolean;
  status: number;
  googleNative: boolean;
  appleNative: boolean;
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

async function sendGoogleOnce(params: {
  memberId: string;
  shopName: string;
  body: string;
}): Promise<{ ok: boolean; status: number }> {
  const first = await sendGoogleWalletMessage(params);
  if (first.ok || !isTransient(first.status)) return first;
  await new Promise((resolve) => setTimeout(resolve, 250));
  return sendGoogleWalletMessage(params);
}

export async function deliverWalletMessage(params: {
  memberId: string;
  shopId?: string;
  passletPassId: string | null;
  shopName: string;
  message: string;
  idempotencyKey: string;
}): Promise<DeliverWalletMessageResult> {
  const gwEnabled = isGoogleWalletEnabled();
  const apEnabled = isAppleWalletEnabled();

  const [gwRes, apRes] = await Promise.all([
    gwEnabled
      ? sendGoogleOnce({
          memberId: params.memberId,
          shopName: params.shopName,
          body: params.message,
        })
      : Promise.resolve({ ok: false, status: 0 }),
    apEnabled
      ? sendAppleWalletMessage({
          memberId: params.memberId,
          shopId: params.shopId,
          message: params.message,
        })
      : Promise.resolve({ ok: false, pushed: 0, registered: false }),
  ]);

  const gwOk = gwRes.ok;
  const gwStatus = gwRes.status;
  const apOk = apRes.ok;

  // Fall back to Passlet only for legacy passes where at least one platform
  // was not delivered natively.
  if (params.passletPassId && isPassletConfigured() && !(gwOk && apOk)) {
    const platforms: ("apple" | "google")[] = [];
    if (!apOk) platforms.push("apple");
    if (!gwOk && gwStatus !== 429) platforms.push("google");

    if (platforms.length > 0) {
      const pRes = await sendPassNotificationOnce(
        String(params.passletPassId),
        params.message,
        params.idempotencyKey,
        platforms
      );
      return {
        ok: gwOk || apOk || pRes.ok,
        status: gwOk || apOk ? 200 : pRes.status,
        googleNative: gwOk,
        appleNative: apOk,
        notification: pRes.notification,
        error:
          gwOk || apOk || pRes.ok
            ? null
            : pRes.errorCode ||
              pRes.message ||
              (pRes.status ? `HTTP_${pRes.status}` : null),
      };
    }
  }

  if (gwOk || apOk) {
    return {
      ok: true,
      status: 200,
      googleNative: gwOk,
      appleNative: apOk,
      error: null,
    };
  }

  if (!params.passletPassId) {
    return {
      ok: false,
      status: gwStatus === 429 ? 429 : 409,
      googleNative: false,
      appleNative: false,
      error: gwStatus === 429 ? "google_daily_cap" : "no_pass",
    };
  }

  return {
    ok: false,
    status: 503,
    googleNative: false,
    appleNative: false,
    error: "passlet_not_configured",
  };
}
