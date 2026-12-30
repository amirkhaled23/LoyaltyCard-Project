import { cookies } from "next/headers";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const STAFF_COOKIE_NAME = "stamp_staff_session";
const SESSION_TTL_SEC = 12 * 60 * 60; // 12 hours

function getSecret(): string {
  const secret = process.env.STAFF_SESSION_SECRET;
  if (!secret) {
    throw new Error("STAFF_SESSION_SECRET is not set");
  }
  return secret;
}

async function hmacSign(payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Buffer.from(sig).toString("base64url");
}

async function hmacVerify(payload: string, signature: string): Promise<boolean> {
  const expected = await hmacSign(payload);
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}

export async function createStaffSessionToken(
  shopId: string,
  staffId?: string,
  staffName?: string | null
): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const payload = Buffer.from(
    JSON.stringify({
      shopId,
      staffId: staffId || null,
      staffName: staffName ? staffName.trim().slice(0, 60) : null,
      exp,
    })
  ).toString("base64url");
  const sig = await hmacSign(payload);
  return `${payload}.${sig}`;
}

export async function verifyStaffSessionToken(
  token: string | undefined
): Promise<{
  shopId: string;
  staffId?: string | null;
  staffName?: string | null;
} | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const valid = await hmacVerify(payload, sig);
  if (!valid) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as {
      shopId?: string;
      staffId?: string | null;
      staffName?: string | null;
      exp?: number;
    };
    if (!parsed.shopId || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return {
      shopId: parsed.shopId,
      staffId: parsed.staffId ?? null,
      staffName: parsed.staffName ?? null,
    };
  } catch {
    return null;
  }
}

export async function getStaffSession(): Promise<{
  shopId: string;
  staffId?: string | null;
  staffName?: string | null;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_COOKIE_NAME)?.value;
  const staffSession = await verifyStaffSessionToken(token);
  if (staffSession) {
    if (staffSession.staffId) {
      try {
        const admin = createAdminClient();
        const { data: st } = await admin
          .from("staff")
          .select("active, name")
          .eq("id", staffSession.staffId)
          .eq("shop_id", staffSession.shopId)
          .maybeSingle();
        if (!st || !st.active) return null;
        return {
          ...staffSession,
          staffName: st.name ? String(st.name) : staffSession.staffName ?? null,
        };
      } catch {
        return null;
      }
    }
    return staffSession;
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: shop } = await supabase
      .from("shops")
      .select("id")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    return shop ? { shopId: shop.id, staffName: "owner" } : null;
  } catch {
    return null;
  }
}
