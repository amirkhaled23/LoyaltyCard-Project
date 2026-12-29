import { notFound, redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { StampGrid } from "@/components/StampGrid";
import { MemberEditor } from "./MemberEditor";
import { memberBalance, shopUnit } from "@/lib/loyalty";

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
  lang: "ar" | "en",
  unit: "points" | "stamps" = "stamps",
  staffLabel: string | null = null
): string {
  // A gift along the way is logged as a zero adjustment carrying the rung in
  // its label, so the history says what actually happened.
  if (kind === "adjust" && (staffLabel || "").startsWith("gift:")) {
    return lang === "ar" ? "هدية اتسلّمت" : "Gift handed over";
  }
  if (lang === "en") {
    switch (kind) {
      case "redeem":
        return "Reward redeemed";
      case "join":
        return "Joined";
      case "undo":
        return "Redemption undone";
      case "adjust":
        return "Card adjusted";
      default:
        return unit === "points" ? "Point" : "Stamp";
    }
  }
  switch (kind) {
    case "redeem":
      return "مكافأة اتصرفت";
    case "join":
      return "انضم للكارت";
    case "undo":
      return "رجّعنا المكافأة";
    case "adjust":
      return "تعديل على الكارت";
    default:
      return unit === "points" ? "نقطة" : "ختم";
  }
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

function formatWhen(iso: string): string {
  return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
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
  const supabase = await createClient();
  const viewer = await getViewer();

  if (!viewer) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, brand_color, reward_target, reward_label, loyalty_mode, points_target")
    .eq("owner_id", viewer.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) redirect("/onboarding");

  const { data: member } = await supabase
    .from("members")
    .select("id, name, phone, stamps, points, lifetime_stamps, card_token, created_at")
    .eq("id", id)
    .eq("shop_id", shop.id)
    .maybeSingle();

  if (!member) notFound();

  // The shop's own unit, so a points member is never shown a stamp grid.
  const { unit, target } = shopUnit(shop);
  const balance = memberBalance(member, unit);
  const currentLabelAr = unit === "points" ? "النقط الحالية" : "الأختام الحالية";
  const secondLabelAr = unit === "points" ? "المطلوبة للمكافأة" : "إجمالي الأختام";
  const secondValue = unit === "points" ? target : member.lifetime_stamps;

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
      <AppSubHeader titleEn={member.name} titleAr={member.name} />

      <div className="bg-white rounded-[22px] p-6 border border-[#EAE4DC] space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[20px] font-bold text-[#1C1917]">
              {member.name}
            </h2>
            <p className="text-[14px] text-[#57534E] tabular-nums" dir="ltr">
              {displayPhone}
            </p>
          </div>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-10 px-4 rounded-[12px] bg-[#25D366] text-white text-[13px] font-semibold inline-flex items-center shrink-0"
          >
            واتساب
          </a>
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
            <p className="text-[12px] text-[#57534E]">{currentLabelAr}</p>
            <p className="text-[18px] font-bold text-[#1C1917] tabular-nums">
              {balance}
            </p>
          </div>
          <div className="rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC] px-4 py-3">
            <p className="text-[12px] text-[#57534E]">{secondLabelAr}</p>
            <p className="text-[18px] font-bold text-[#1C1917] tabular-nums">
              {secondValue}
            </p>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#EAE4DC]">
          <h3 className="text-[14px] font-bold text-[#1C1917]">آخر الزيارات</h3>
          {history.length === 0 ? (
            <p className="text-[13px] text-[#57534E]">لسه مفيش زيارات مسجلة.</p>
          ) : (
            <div className="divide-y divide-[#EAE4DC]">
              {history.map((v) => (
                <div
                  key={v.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div className="flex flex-col">
                    <span className="font-medium text-[#1C1917]">
                      {visitLabel(v.kind, "ar", unit, v.staff_label)}
                    </span>
                    <span className="text-[12px] text-[#57534E]">
                      {whoLabel(v.staff_label, "ar")}
                    </span>
                  </div>
                  <span className="text-[#57534E] tabular-nums" dir="ltr">
                    {formatWhen(v.created_at)}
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
