/**
 * Unified, low-latency native wallet message delivery for Seal.
 *
 * Server-only: sends directly to native Google Wallet (`addMessage` with
 * TEXT_AND_NOTIFY, ~1-3s on Android) and native Apple Wallet (direct HTTP/2
 * APNs push + back-field `changeMessage`) whenever enabled, with one retry on
 * transient failures.
 */
import {
  isGoogleWalletEnabled,
  sendGoogleWalletMessage,
} from "@/lib/google-wallet";
import {
  isAppleWalletEnabled,
  sendAppleWalletMessage,
} from "@/lib/apple-wallet";

export interface DeliverWalletMessageResult {
  ok: boolean;
  status: number;
  googleNative: boolean;
  appleNative: boolean;
  error?: string | null;
}

/** A network drop or a 5xx is worth one more try; a refusal or a cap is not. */
function isTransient(status: number): boolean {
  return status === 0 || status >= 500;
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
  shopName: string;
  message: string;
  idempotencyKey: string;
}): Promise<DeliverWalletMessageResult> {
  const gwEnabled = isGoogleWalletEnabled();
  const apEnabled = isAppleWalletEnabled();

  if (!gwEnabled && !apEnabled) {
    return {
      ok: false,
      status: 503,
      googleNative: false,
      appleNative: false,
      error: "wallet_not_configured",
    };
  }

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

  if (gwOk || apOk) {
    return {
      ok: true,
      status: 200,
      googleNative: gwOk,
      appleNative: apOk,
      error: null,
    };
  }

  return {
    ok: false,
    status: gwStatus === 429 ? 429 : 409,
    googleNative: false,
    appleNative: false,
    error: gwStatus === 429 ? "google_daily_cap" : "no_pass",
  };
}
