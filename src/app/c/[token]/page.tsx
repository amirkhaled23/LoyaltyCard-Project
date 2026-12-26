import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { createAdminClient } from "@/lib/supabase/server";
import { getSiteUrl, getMissingEnvVars } from "@/lib/env";
import { SetupScreen } from "@/components/SetupScreen";
import { CardView } from "./CardView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "كارتك — ستامب",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function CardPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ wallet?: string }>;
}) {
  const missing = getMissingEnvVars();
  if (missing.length > 0) {
    return <SetupScreen missing={missing} />;
  }

  const { token } = await params;
  const { wallet } = await searchParams;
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
    has_apple_pass?: boolean;
  };

  const cardUrl = `${getSiteUrl()}/c/${token}`;
  const qrSvg = await QRCode.toString(cardUrl, {
    type: "svg",
    margin: 1,
    width: 96,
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
      walletStatus={wallet}
    />
  );
}
