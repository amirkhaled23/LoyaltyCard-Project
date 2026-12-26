import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { createAdminClient } from "@/lib/supabase/server";
import { getSiteUrl, getMissingEnvVars, isWalletConfigured } from "@/lib/env";
import { SetupScreen } from "@/components/SetupScreen";
import { CardView } from "./CardView";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const lang = cookieStore.get("stamp_lang")?.value === "ar" ? "ar" : "en";
  return {
    title: lang === "ar" ? "كارتك — ستامب" : "Your card — Stamp",
    robots: {
      index: false,
      follow: false,
    },
  };
}

type ShopRow = {
  address?: string | null;
  hours?: string | null;
  location_message?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

/** Last 8 digits of the phone, grouped 4-4: the code staff can type in. */
function memberCodeFrom(phone: string | null | undefined): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length < 8) return "";
  const tail = digits.slice(-8);
  return `${tail.slice(0, 4)} ${tail.slice(4)}`;
}

export default async function CardPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const missing = getMissingEnvVars();
  if (missing.length > 0) {
    return <SetupScreen missing={missing} />;
  }

  const { token } = await params;
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("card_state", { p_token: token });

  if (error || !data || data.length === 0) {
    notFound();
  }

  const state = data[0] as {
    shop_name: string;
    brand_color: string;
    logo_url: string | null;
    member_name: string;
    stamps: number;
    reward_target: number;
    reward_label: string;
    created_at: string;
  };

  // Optional extras for the card footer and the member code. select("*") on the
  // joined shop means a shop without address/hours columns simply renders less.
  const { data: extra } = await admin
    .from("members")
    .select("phone, shops(*)")
    .eq("card_token", token)
    .maybeSingle();

  const extraRow = extra as
    | { phone?: string | null; shops?: ShopRow | ShopRow[] | null }
    | null;
  const shopRow: ShopRow = Array.isArray(extraRow?.shops)
    ? extraRow?.shops[0] ?? {}
    : extraRow?.shops ?? {};

  const shopAddress = (shopRow.address || shopRow.location_message || "").trim();
  const lat = typeof shopRow.latitude === "number" ? shopRow.latitude : null;
  const lng = typeof shopRow.longitude === "number" ? shopRow.longitude : null;
  const directionsUrl = shopAddress
    ? lat !== null && lng !== null
      ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
          shopAddress
        )}`
    : "";

  const cardUrl = `${getSiteUrl()}/c/${token}`;
  const qrSvg = await QRCode.toString(cardUrl, {
    type: "svg",
    margin: 0,
    width: 124,
    errorCorrectionLevel: "M",
    color: {
      dark: "#1C1917",
      light: "#FFFFFF",
    },
  });

  return (
    <CardView
      token={token}
      initialState={state}
      qrSvg={qrSvg}
      memberCode={memberCodeFrom(extraRow?.phone)}
      shopAddress={shopAddress}
      shopHours={(shopRow.hours || "").trim()}
      directionsUrl={directionsUrl}
      walletEnabled={isWalletConfigured()}
    />
  );
}
