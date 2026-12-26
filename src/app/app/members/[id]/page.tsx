import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { StampGrid } from "@/components/StampGrid";

export const dynamic = "force-dynamic";

export default async function MemberDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, brand_color, reward_target, reward_label")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) redirect("/onboarding");

  const { data: member } = await supabase
    .from("members")
    .select("id, name, phone, stamps, card_token, created_at")
    .eq("id", id)
    .eq("shop_id", shop.id)
    .maybeSingle();

  if (!member) notFound();

  const { data: visits } = await supabase
    .from("visits")
    .select("id, kind, created_at")
    .eq("member_id", member.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const displayPhone =
    member.phone.startsWith("20") && member.phone.length === 12
      ? `0${member.phone.slice(2)}`
      : member.phone;

  const waUrl = `https://wa.me/${member.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
    `أهلاً يا ${member.name} من ${shop.name}! معاك ${member.stamps} من ${shop.reward_target} أختام.`
  )}`;

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-2xl mx-auto space-y-6">
      <AppSubHeader titleEn={member.name} titleAr={member.name} />

      <div className="bg-white rounded-[22px] p-6 border border-[#EAE4DC] space-y-5">
        <div className="flex items-center justify-between">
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
            className="h-10 px-4 rounded-[12px] bg-[#25D366] text-white text-[13px] font-semibold inline-flex items-center"
          >
            واتساب
          </a>
        </div>

        <StampGrid
          stamps={member.stamps}
          target={shop.reward_target}
          brandColor={shop.brand_color || "#A8532A"}
          lightBg
        />

        <div className="space-y-2 pt-2 border-t border-[#EAE4DC]">
          <h3 className="text-[14px] font-bold text-[#1C1917]">آخر 5 زيارات</h3>
          {!visits || visits.length === 0 ? (
            <p className="text-[13px] text-[#57534E]">لسه مفيش زيارات مسجلة.</p>
          ) : (
            <div className="divide-y divide-[#EAE4DC]">
              {visits.map((v) => (
                <div
                  key={v.id}
                  className="py-2 flex items-center justify-between text-[13px]"
                >
                  <span className="font-medium text-[#1C1917]">
                    {v.kind === "redeem" ? "مكافأة اتصرفت" : "ختم"}
                  </span>
                  <span className="text-[#57534E] tabular-nums" dir="ltr">
                    {new Date(v.created_at).toLocaleDateString("en-GB")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
