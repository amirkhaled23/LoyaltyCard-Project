import { SignJWT, importPKCS8 } from "jose";
import { getSiteUrl, isWalletConfigured } from "./env";
import { detectCardLang, unitWord } from "./card-messages";

let loggedBootStatus = false;

export function logWalletBootStatusOnce() {
  if (loggedBootStatus) return;
  loggedBootStatus = true;
  if (!isWalletConfigured()) {
    console.info("[Stamp] Google Wallet is not configured — running in browser-card demo mode.");
  }
}

async function getGoogleAccessToken(): Promise<string | null> {
  if (!isWalletConfigured()) return null;

  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!;
  const privateKeyPem = process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n");
  const key = await importPKCS8(privateKeyPem, "RS256");

  const jwt = await new SignJWT({
    scope: "https://www.googleapis.com/auth/wallet_object.issuer",
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(email)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(key);

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!res.ok) {
    throw new Error(`Google OAuth failed: ${res.status}`);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function createLoyaltyClass(shop: {
  slug: string;
  name: string;
  logo_url: string | null;
  brand_color: string;
}): Promise<string | null> {
  logWalletBootStatusOnce();
  if (!isWalletConfigured()) return null;

  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID!;
  const classId = `${issuerId}.shop_${shop.slug.replace(/-/g, "_")}`;
  const token = await getGoogleAccessToken();
  if (!token) return null;

  const body = {
    id: classId,
    issuerName: shop.name,
    programName: shop.name,
    programLogo: {
      sourceUri: {
        uri:
          shop.logo_url ||
          `${getSiteUrl()}/api/shop-icon/${shop.slug}/512`,
      },
    },
    hexBackgroundColor: shop.brand_color || "#A8532A",
    reviewStatus: "UNDER_REVIEW",
    countryCode: "EG",
  };

  const res = await fetch(
    "https://walletobjects.googleapis.com/walletobjects/v1/loyaltyClass",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok && res.status !== 409) {
    console.error("[Stamp] Failed to create loyaltyClass:", await res.text());
    return null;
  }

  return classId;
}

export function buildLoyaltyObject(params: {
  memberId: string;
  memberName: string;
  stamps: number;
  rewardTarget: number;
  rewardLabel: string;
  cardToken: string;
  shopSlug: string;
  brandColor: string;
  memberCode?: string;
  mode?: "stamps" | "points";
  lang?: "en" | "ar";
}) {
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID!;
  const classId = `${issuerId}.shop_${params.shopSlug.replace(/-/g, "_")}`;
  const objectId = `${issuerId}.member_${params.memberId}`;
  const mode = params.mode || "stamps";
  const lang = params.lang || detectCardLang({ rewardLabel: params.rewardLabel });
  const remaining = Math.max(0, params.rewardTarget - params.stamps);
  const label =
    lang === "ar"
      ? mode === "points"
        ? "نقاط"
        : "ستامب"
      : mode === "points"
        ? "POINTS"
        : "STAMPS";
  const header = lang === "ar" ? "المكافأة" : "REWARD";
  const rewardLine =
    lang === "ar"
      ? remaining === 0
        ? "مكافأتك جاهزة"
        : `باقي ${remaining} ${mode === "points" ? "نقطة" : "ختم"} على ${params.rewardLabel}`
      : remaining === 0
        ? "Your reward is ready"
        : `${remaining} more ${unitWord(remaining, mode)} for ${params.rewardLabel}`;

  return {
    id: objectId,
    classId,
    state: "ACTIVE",
    accountName: params.memberName,
    accountId: params.memberId,
    hexBackgroundColor: params.brandColor || "#A8532A",
    loyaltyPoints: {
      label,
      balance: {
        string: String(params.stamps),
      },
    },
    textModulesData: [
      {
        id: "reward_status",
        header,
        body: rewardLine,
      },
    ],
    barcode: {
      type: "QR_CODE",
      value: `${getSiteUrl()}/c/${params.cardToken}`,
      ...(params.memberCode ? { alternateText: params.memberCode } : {}),
    },
  };
}

export async function createSaveWalletUrl(params: {
  memberId: string;
  memberName: string;
  stamps: number;
  rewardTarget: number;
  rewardLabel: string;
  cardToken: string;
  shopSlug: string;
  brandColor: string;
  memberCode?: string;
  mode?: "stamps" | "points";
  lang?: "en" | "ar";
}): Promise<string | null> {
  logWalletBootStatusOnce();
  if (!isWalletConfigured()) return null;

  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!;
  const privateKeyPem = process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n");
  const key = await importPKCS8(privateKeyPem, "RS256");

  const loyaltyObject = buildLoyaltyObject(params);

  const jwt = await new SignJWT({
    iss: email,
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

  return `https://pay.google.com/gp/v/save/${jwt}`;
}

export async function patchLoyaltyObjectInBackground(params: {
  memberId: string;
  stamps: number;
  rewardTarget: number;
  rewardLabel: string;
  mode?: "stamps" | "points";
  lang?: "en" | "ar";
}) {
  if (!isWalletConfigured()) return;

  const attempt = async () => {
    const token = await getGoogleAccessToken();
    if (!token) return;
    const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID!;
    const objectId = `${issuerId}.member_${params.memberId}`;
    const mode = params.mode || "stamps";
    const lang = params.lang || detectCardLang({ rewardLabel: params.rewardLabel });
    const remaining = Math.max(0, params.rewardTarget - params.stamps);
    const label =
      lang === "ar"
        ? mode === "points"
          ? "نقاط"
          : "ستامب"
        : mode === "points"
          ? "POINTS"
          : "STAMPS";
    const header = lang === "ar" ? "المكافأة" : "REWARD";
    const rewardLine =
      lang === "ar"
        ? remaining === 0
          ? "مكافأتك جاهزة"
          : `باقي ${remaining} ${mode === "points" ? "نقطة" : "ختم"} على ${params.rewardLabel}`
        : remaining === 0
          ? "Your reward is ready"
          : `${remaining} more ${unitWord(remaining, mode)} for ${params.rewardLabel}`;

    const res = await fetch(
      `https://walletobjects.googleapis.com/walletobjects/v1/loyaltyObject/${encodeURIComponent(
        objectId
      )}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          loyaltyPoints: {
            label,
            balance: { string: String(params.stamps) },
          },
          textModulesData: [
            {
              id: "reward_status",
              header,
              body: rewardLine,
            },
          ],
        }),
      }
    );
    if (!res.ok && res.status !== 404) {
      throw new Error(`Wallet PATCH failed: ${res.status}`);
    }
  };

  try {
    await attempt();
  } catch (err) {
    console.warn("[Stamp] Wallet PATCH failed, retrying once:", err);
    try {
      await attempt();
    } catch (retryErr) {
      console.error("[Stamp] Wallet PATCH retry failed:", retryErr);
    }
  }
}
