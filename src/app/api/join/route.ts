import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/phone";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createSaveWalletUrl } from "@/lib/wallet";
import { isWalletConfigured } from "@/lib/env";
import { syncPass } from "@/lib/passlet";
import { getShopSubscription } from "@/lib/billing";
import { recordVisit } from "@/lib/visits";
import { parseMode, parseProgram, type Program } from "@/lib/loyalty";

/** One named cookie out of a Cookie header, or null. */
function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

const joinSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{3,40}$/),
  name: z.string().trim().min(1, "اكتب اسمك").max(80),
  phone: z.string().trim().min(8, "رقم الموبايل مش مظبوط").max(30),
  /** Only read when the shop offers both cards and the member picks one. */
  program: z.enum(["stamps", "points"]).optional(),
});

/** The card an existing member already holds. Missing column means stamps. */
async function readProgram(
  admin: ReturnType<typeof createAdminClient>,
  memberId: string
): Promise<Program> {
  const { data } = await admin
    .from("members")
    .select("program")
    .eq("id", memberId)
    .maybeSingle();
  return parseProgram(data?.program);
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`join:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "حاول تاني بعد شوية" },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const parsed = joinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "تأكد من الاسم ورقم الموبايل" },
      { status: 400 }
    );
  }

  const normalizedPhone = normalizePhone(parsed.data.phone);
  if (!normalizedPhone) {
    return NextResponse.json(
      { error: "رقم الموبايل لازم يكون ١٠ أرقام على الأقل" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: shop, error: shopError } = await admin
    .from("shops")
    .select(
      "id, slug, name, brand_color, logo_url, reward_target, reward_label, plan_id, subscription_status, trial_ends_at, paid_until, created_at"
    )
    .eq("slug", parsed.data.slug)
    .single();

  if (shopError || !shop) {
    return NextResponse.json({ error: "المحل ده مش موجود" }, { status: 404 });
  }

  // The shop decides what it offers; when it offers both, the member picks.
  // Its own query: a database without the points migration is a stamp shop.
  const { data: modeRow } = await admin
    .from("shops")
    .select("loyalty_mode")
    .eq("id", shop.id)
    .maybeSingle();
  const mode = parseMode(modeRow?.loyalty_mode);
  const program: Program =
    mode === "both" ? parseProgram(parsed.data.program) : mode;

  // Is this number already a member here?
  const { data: existingMember } = await admin
    .from("members")
    .select("id, card_token")
    .eq("shop_id", shop.id)
    .eq("phone", normalizedPhone)
    .maybeSingle();

  // A card belongs to the phone that owns it. Typing a number is not proof that
  // the number is yours, so a number that already belongs to a member is told
  // exactly that: no card link, no card token, no wallet pass. Handing the card
  // over here would let anyone who knows a customer's number take their card,
  // their name and their stamps. The counter is the place to prove it: the staff
  // screen opens the member's card for them.
  if (existingMember) {
    // The device that joined keeps the card's token in a cookie. If it is here
    // and it is this member's, the phone is the proof: hand the card back so a
    // member who removed the pass is not locked out of their own card. Without
    // that cookie nothing is handed over - typing a number is still not proof.
    const cookieToken = readCookie(request.headers.get("cookie"), "stamp_card");
    const ownsThisCard =
      Boolean(cookieToken) &&
      Boolean(existingMember.card_token) &&
      cookieToken === existingMember.card_token;

    if (ownsThisCard) {
      return NextResponse.json({
        existing: true,
        already_member: false,
        cardPath: `/c/${existingMember.card_token}`,
        shop_name: shop.name,
      });
    }

    return NextResponse.json({
      existing: true,
      already_member: true,
      program: await readProgram(admin, existingMember.id),
      shop_name: shop.name,
    });
  }

  const subscription = getShopSubscription(shop);
  if (subscription.isExpired) {
    return NextResponse.json(
      {
        error:
          "الاشتراك انتهى — التسجيل الجديد متوقف مؤقتًا، كلّم صاحب المحل",
      },
      { status: 403 }
    );
  }

  const { data: created, error: createError } = await admin
    .from("members")
    .insert({
      shop_id: shop.id,
      name: parsed.data.name,
      phone: normalizedPhone,
    })
    .select("id, name, stamps, card_token, created_at, passlet_pass_id, passlet_revision")
    .single();

  if (createError || !created) {
    return NextResponse.json(
      { error: "حصلت مشكلة، جرّب تاني" },
      { status: 500 }
    );
  }

  // The card type is written after the insert so a member row that predates
  // the points migration can still be created.
  if (program === "points") {
    const { error: programError } = await admin
      .from("members")
      .update({ program: "points" })
      .eq("id", created.id);
    if (programError) {
      console.error("[points] program write failed:", programError.message);
    }
  }

  await recordVisit({ shopId: shop.id, memberId: created.id, kind: "join" });

  // The wallet pass is a stamp card. A points member gets the web card, so no
  // pass is issued that would show a stamp count they do not earn.
  if (program !== "points") {
    try {
      await syncPass(created, shop);
    } catch (err) {
      console.error("[Passlet] Join sync failed:", err);
    }
  }

  let saveUrl: string | null = null;
  if (program !== "points" && isWalletConfigured()) {
    try {
      saveUrl = await createSaveWalletUrl({
        memberId: created.id,
        memberName: created.name,
        stamps: created.stamps,
        rewardTarget: shop.reward_target,
        rewardLabel: shop.reward_label,
        cardToken: created.card_token,
        shopSlug: shop.slug,
        brandColor: shop.brand_color,
      });
    } catch (err) {
      console.error("[Stamp] Failed to create saveUrl:", err);
    }
  }

  return NextResponse.json({
    cardPath: `/c/${created.card_token}`,
    saveUrl,
    existing: false,
    program,
  });
}
