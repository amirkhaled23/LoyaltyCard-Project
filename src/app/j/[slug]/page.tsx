import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { isWalletConfigured, getMissingEnvVars, getSiteUrl } from "@/lib/env";
import { SetupScreen } from "@/components/SetupScreen";
import { getShopSubscription } from "@/lib/billing";
import { JoinForm } from "./JoinForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const base = getSiteUrl();

  // Each shop gets its own manifest and home-screen icon, so adding the card to
  // the home screen opens that shop's join page, not the owner dashboard.
  return {
    title: "خد كارتك — ستامب",
    manifest: `${base}/j/${slug}/manifest.webmanifest`,
    icons: {
      apple: `${base}/api/shop-icon/${slug}/180`,
    },
  };
}

export default async function JoinPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const missing = getMissingEnvVars();
  if (missing.length > 0) {
    return <SetupScreen missing={missing} />;
  }

  const { slug } = await params;
  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select(
      "name, slug, logo_url, brand_color, reward_target, reward_label, plan_id, subscription_status, trial_ends_at, paid_until, created_at"
    )
    .eq("slug", slug)
    .single();

  if (!shop) {
    notFound();
  }

  const isExpired = getShopSubscription(shop).isExpired;
  const walletEnabled = isWalletConfigured();

  return (
    <main className="min-h-dvh flex items-center justify-center p-5 md:p-8 bg-[#FBF8F4]">
      <div className="w-full max-w-[400px] bg-white rounded-[16px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,.06),0_8px_24px_rgba(28,25,23,.06)]">
        <div className="mb-4">
          {shop.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shop.logo_url}
              alt={shop.name}
              className="object-cover border border-[#EAE4DC]"
              style={{ width: 56, height: 56, borderRadius: 16 }}
            />
          ) : (
            <div
              className="flex items-center justify-center text-white font-display font-bold"
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                backgroundColor: shop.brand_color || "#A8532A",
                fontSize: 24,
              }}
            >
              {shop.name.trim().slice(0, 1)}
            </div>
          )}
        </div>

        <span className="block text-[15px] font-semibold text-[#57534E] mb-1">
          {shop.name}
        </span>
        <h1 className="font-display text-[22px] font-semibold text-[#1C1917] mb-1">
          خد كارتك
        </h1>
        <p className="text-[15px] text-[#57534E] mb-6">
          اكتب اسمك ورقم موبايلك، والكارت هيفتح على طول.
        </p>

        {isExpired && (
          <p className="mb-4 rounded-[12px] bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-[13px] font-medium text-amber-900">
            تسجيل الأعضاء الجدد متوقف مؤقتًا. لو عندك كارت بالفعل، اكتب رقمك وهيفتح عادي.
          </p>
        )}

        <JoinForm
          slug={shop.slug}
          brandColor={shop.brand_color || "#A8532A"}
          walletEnabled={walletEnabled}
        />
      </div>
    </main>
  );
}
