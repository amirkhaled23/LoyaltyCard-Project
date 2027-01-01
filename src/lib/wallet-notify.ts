/**
 * Unified, low-latency native wallet message delivery for Seal.
 *
 * Server-only: sends directly to native Google Wallet (`addMessage` with
 * TEXT_AND_NOTIFY, ~1-3s on Android) and native Apple Wallet (direct HTTP/2
 * APNs push + back-field `changeMessage`) whenever enabled & verified, with
 * one retry on transient failures.
 */
import {
  getGooglePassMemberIds,
  isGoogleWalletEnabled,
  sendGoogleWalletMessage,
} from "@/lib/google-wallet";
import {
  getAppleRegisteredMemberIds,
  isAppleWalletVerified,
  sendAppleWalletMessage,
} from "@/lib/apple-wallet";
import { getSiteUrl } from "@/lib/env";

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

/**
 * Ensures the member's direct card link is carried in the message body so a
 * member can open their card and add the wallet pass in one tap.
 */
export function appendCardLink(
  message: string,
  cardToken?: string | null,
  siteUrl?: string
): string {
  const cleanMsg = (message || "").trim();
  const token = (cardToken || "").trim();
  if (!token) return cleanMsg;
  const base = (siteUrl || getSiteUrl()).replace(/\/+$/, "");
  const cardUrl = `${base}/c/${encodeURIComponent(token)}`;
  if (cleanMsg.includes(`/c/${token}`) || cleanMsg.includes(cardUrl)) {
    return cleanMsg;
  }
  return cleanMsg ? `${cleanMsg}\n${cardUrl}` : cardUrl;
}

/**
 * Returns the sets of member IDs in a shop that currently hold a deliverable
 * native wallet pass (Google Wallet object, and verified Apple Wallet pass).
 */
export async function getDeliverablePassMemberIds(shopId: string): Promise<{
  deliverable: Set<string>;
  google: Set<string>;
  apple: Set<string>;
}> {
  const [google, apple] = await Promise.all([
    isGoogleWalletEnabled()
      ? getGooglePassMemberIds(shopId)
      : Promise.resolve(new Set<string>()),
    isAppleWalletVerified()
      ? getAppleRegisteredMemberIds(shopId)
      : Promise.resolve(new Set<string>()),
  ]);
  const deliverable = new Set<string>();
  for (const id of google) deliverable.add(id);
  for (const id of apple) deliverable.add(id);
  return { deliverable, google, apple };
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
  const apEnabled = isAppleWalletVerified();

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
