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
    const issues = parsed.error.issues;
    if (issues.some((i) => i.path[0] === "phone")) {
      return NextResponse.json(
        {
          error: "رقم الموبايل مش مظبوط — لازم يكون ١٠ أرقام على الأقل",
          field: "phone",
          code: "invalid_phone",
        },
        { status: 400 }
      );
    }
    if (issues.some((i) => i.path[0] === "name")) {
      return NextResponse.json(
        { error: "اكتب اسمك", field: "name", code: "invalid_name" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "بيانات غير صالحة", code: "bad_request" },
      { status: 400 }
    );
  }

  const normalizedPhone = normalizePhone(parsed.data.phone);
  if (!normalizedPhone) {
    return NextResponse.json(
      {
        error: "رقم الموبايل مش مظبوط — لازم يكون ١٠ أرقام على الأقل",
        field: "phone",
        code: "invalid_phone",
      },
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

  // The owner's call: a returning member who types their name and number gets
  // their card page, first time or tenth time. The page they land on shows only
  // what a card needs - the count, the reward, the QR and the two wallet
  // buttons - so the exposure is the card itself and nothing else.
  if (existingMember) {
    return NextResponse.json({
      existing: true,
      already_member: false,
      cardPath: existingMember.card_token ? `/c/${existingMember.card_token}` : null,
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

  // Every member gets a pass, whichever way they earn: a points card reads
  // POINTS 0 / 500 and a stamp card STAMPS 0 / 8, so the pass and the web card
  // always say the same thing. The shop's points target is read inside syncPass.
  try {
    await syncPass({ ...created, points: 0, program }, { ...shop, mode });
  } catch (err) {
    console.error("[Passlet] Join sync failed:", err);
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
