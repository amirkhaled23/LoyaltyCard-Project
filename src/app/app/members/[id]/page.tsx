import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { StampGrid } from "@/components/StampGrid";
import { MemberEditor } from "./MemberEditor";
import { memberBalance, parseEgpPerPoint, shopUnit } from "@/lib/loyalty";

export const dynamic = "force-dynamic";

interface VisitRow {
  id: string;
  kind: string;
  delta: number | null;
  staff_label: string | null;
  created_at: string;
}

const HISTORY_LIMIT = 8;

function visitLabel(
  kind: string,
  delta: number | null,
  lang: "ar" | "en",
  unit: "points" | "stamps" = "stamps",
  staffLabel: string | null = null,
  egpPerPoint = 10
): string {
  // A gift along the way is logged as a zero adjustment carrying the rung in
  // its label, so the history says what actually happened.
  if (kind === "adjust" && (staffLabel || "").startsWith("gift:")) {
    return lang === "ar" ? "هدية اتسلّمت" : "Gift handed over";
  }
  if (kind === "join") {
    return lang === "en" ? "Joined" : "انضم للكارت";
  }
  if (kind === "undo") {
    return lang === "en" ? "Redemption undone" : "رجّعنا المكافأة";
  }
  if (kind === "adjust") {
    const d = Number(delta ?? 0);
    if (d !== 0) {
      const signed = d > 0 ? `+${d}` : String(d);
      return lang === "en"
        ? `Card adjusted (${signed})`
        : `تعديل على الكارت (${signed})`;
    }
    return lang === "en" ? "Card adjusted" : "تعديل على الكارت";
  }
  if (kind === "redeem") {
    const spent = Math.abs(Number(delta ?? 0)) || 0;
    if (spent > 0) {
      if (lang === "en") {
        return `Reward redeemed (-${spent} ${unit === "points" ? "pts" : "stamps"})`;
      }
      return `مكافأة اتصرفت (-${spent} ${unit === "points" ? "نقطة" : "أختام"})`;
    }
    return lang === "en" ? "Reward redeemed" : "مكافأة اتصرفت";
  }

  // kind === "stamp" (earn)
  if (unit === "points") {
    const pts = Math.max(1, Math.abs(Number(delta ?? 0)) || 1);
    const egp = Math.round(pts * egpPerPoint);
    if (lang === "en") {
      return egp > 0
        ? `+${pts} ${pts === 1 ? "pt" : "pts"} (${egp} EGP)`
        : `+${pts} ${pts === 1 ? "pt" : "pts"}`;
    }
    const w = pts === 1 ? "نقطة" : pts === 2 ? "نقطتين" : pts <= 10 ? "نقط" : "نقطة";
    return egp > 0 ? `+${pts} ${w} · ${egp} ج.م` : `+${pts} ${w}`;
  }

  const n = Math.max(1, Math.abs(Number(delta ?? 0)) || 1);
  if (lang === "en") {
    return `+${n} ${n === 1 ? "stamp" : "stamps"}`;
  }
  const w = n === 1 ? "ختم" : n === 2 ? "ختمين" : n <= 10 ? "أختام" : "ختم";
  return `+${n} ${w}`;
}

function whoLabel(staffLabel: string | null, lang: "ar" | "en"): string {
  const who = (staffLabel || "").trim();
  if (who.startsWith("gift:")) {
    return lang === "ar" ? "الستاف" : "Staff";
  }
  if (!who || who === "staff") {
    return lang === "ar" ? "الستاف" : "Staff";
  }
  return who;
}

function formatBirthday(mmdd: string | null | undefined, lang: "ar" | "en"): string | null {
  if (!mmdd) return null;
  const match = String(mmdd).trim().match(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
  if (!match) return null;
  const monthIdx = Number(match[1]) - 1;
  const day = Number(match[2]);
  const monthsEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthsAr = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  return lang === "ar" ? `${day} ${monthsAr[monthIdx]}` : `${monthsEn[monthIdx]} ${day}`;
}

function formatWhen(iso: string, lang: "ar" | "en"): string {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default async function MemberDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();
  const lang: "ar" | "en" =
    (cookieStore.get("stamp_lang")?.value || cookieStore.get("stamp_card_lang")?.value) === "ar"
      ? "ar"
      : "en";
  const supabase = await createClient();
  const viewer = await getViewer();

  if (!viewer) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select(
      "id, name, brand_color, reward_target, reward_label, loyalty_mode, points_target, egp_per_point"
    )
    .eq("owner_id", viewer.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) redirect("/onboarding");

  let birthdayMmDd: string | null = null;
  const { data: fullMember, error: memberErr } = await supabase
    .from("members")
    .select(
      "id, name, phone, stamps, points, lifetime_stamps, card_token, created_at, birthday_mmdd"
    )
    .eq("id", id)
    .eq("shop_id", shop.id)
    .maybeSingle();

  let member = fullMember as
    | {
        id: string;
        name: string;
        phone: string;
        stamps: number;
        points: number | null;
        lifetime_stamps: number | null;
        card_token: string;
        created_at: string;
        birthday_mmdd?: string | null;
      }
    | null;

  if (memberErr) {
    const { data: fallbackMember } = await supabase
      .from("members")
      .select("id, name, phone, stamps, points, lifetime_stamps, card_token, created_at")
      .eq("id", id)
      .eq("shop_id", shop.id)
      .maybeSingle();
    member = fallbackMember as typeof member;
  } else {
    birthdayMmDd = member?.birthday_mmdd ?? null;
  }

  if (!member) notFound();
  const birthdayLabel = formatBirthday(birthdayMmDd, lang);

  // The shop's own unit, so a points member is never shown a stamp grid.
  const { unit, target } = shopUnit(shop);
  const egpPerPoint = parseEgpPerPoint(shop.egp_per_point);
  const balance = memberBalance(member, unit);
  const currentLabel =
    lang === "ar"
      ? unit === "points"
        ? "النقط الحالية"
        : "الأختام الحالية"
      : unit === "points"
        ? "Current points"
        : "Current stamps";
  const secondLabel =
    lang === "ar"
      ? unit === "points"
        ? "المطلوبة للمكافأة"
        : "إجمالي الأختام"
      : unit === "points"
        ? "Points for reward"
        : "Lifetime stamps";
  const secondValue =
    unit === "points"
      ? target
      : Math.max(Number(member.lifetime_stamps) || 0, balance);

  const { data: events } = await supabase
    .from("stamp_events")
    .select("id, kind, delta, staff_label, created_at")
    .eq("member_id", member.id)
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false })
    .limit(HISTORY_LIMIT);

  const history: VisitRow[] = [
    ...((events as VisitRow[] | null) ?? []),
    {
      id: `join-${member.id}`,
      kind: "join",
      delta: 0,
      staff_label: null,
      created_at: member.created_at,
    },
  ]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .slice(0, HISTORY_LIMIT);

  const displayPhone =
    member.phone.startsWith("20") && member.phone.length === 12
      ? `0${member.phone.slice(2)}`
      : member.phone;

  const waUrl = `https://wa.me/${member.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
    `أهلاً يا ${member.name} من ${shop.name}! معاك ${balance} من ${target} ${unit === "points" ? "نقط" : "أختام"}.`
  )}`;

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-2xl mx-auto space-y-6">
      <AppSubHeader titleEn={member.name} titleAr={member.name} backHref="/app/members" />

      <div className="bg-white rounded-[22px] p-6 border border-[#EAE4DC] space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[20px] font-bold text-[#1C1917]">
              {member.name}
            </h2>
            <p className="text-[14px] text-[#57534E] tabular-nums" dir="ltr">
              {displayPhone}
            </p>
            <p className="text-[12.5px] text-[#57534E] mt-0.5">
              {lang === "ar" ? "عيد الميلاد" : "Birthday"}:{" "}
              <span className="font-medium text-[#1C1917]">
                {birthdayLabel || (lang === "ar" ? "غير مسجل" : "Not set")}
              </span>
            </p>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-[12px] bg-[#25D366] text-white text-[13px] font-semibold inline-flex items-center shrink-0"
            >
              {lang === "ar" ? "افتح في واتساب" : "Open in WhatsApp"}
            </a>
            <span className="text-[10.5px] text-[#57534E]">
              {lang === "ar" ? "بتضغط إرسال بنفسك" : "You press Send in WhatsApp"}
            </span>
          </div>
        </div>

        {/* A stamp card draws its slots; a points card counts up to hundreds,
            so it gets a bar instead of a wall of 500 circles. */}
        {unit === "stamps" ? (
          <StampGrid
            stamps={balance}
            target={target}
            brandColor={shop.brand_color || "#A8532A"}
            lightBg
          />
        ) : (
          <div className="space-y-2">
            <div className="h-3 rounded-full bg-[#EAE4DC] overflow-hidden">
              <div
                className="h-full"
                style={{
                  width: `${Math.min(100, Math.round((balance / target) * 100))}%`,
                  background: shop.brand_color || "#A8532A",
                }}
              />
            </div>
            <p className="text-[12px] text-[#57534E] tabular-nums" dir="ltr">
              {balance} / {target}
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC] px-4 py-3">
            <p className="text-[12px] text-[#57534E]">{currentLabel}</p>
            <p className="text-[18px] font-bold text-[#1C1917] tabular-nums">
              {balance}
            </p>
          </div>
          <div className="rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC] px-4 py-3">
            <p className="text-[12px] text-[#57534E]">{secondLabel}</p>
            <p className="text-[18px] font-bold text-[#1C1917] tabular-nums">
              {secondValue}
            </p>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#EAE4DC]">
          <h3 className="text-[14px] font-bold text-[#1C1917]">
            {lang === "ar" ? "آخر الزيارات" : "Recent visits"}
          </h3>
          {history.length === 0 ? (
            <p className="text-[13px] text-[#57534E]">
              {lang === "ar" ? "لسه مفيش زيارات مسجلة." : "No visits recorded yet."}
            </p>
          ) : (
            <div className="divide-y divide-[#EAE4DC]">
              {history.map((v) => (
                <div
                  key={v.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div className="flex flex-col">
                    <span className="font-medium text-[#1C1917]">
                      {visitLabel(v.kind, v.delta, lang, unit, v.staff_label, egpPerPoint)}
                    </span>
                    <span className="text-[12px] text-[#57534E]">
                      {whoLabel(v.staff_label, lang)}
                    </span>
                  </div>
                  <span className="text-[#57534E] tabular-nums" dir="ltr">
                    {formatWhen(v.created_at, lang)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <MemberEditor
        memberId={member.id}
        memberName={member.name}
        memberPhone={displayPhone}
        shopName={shop.name}
      />
    </main>
  );
}
