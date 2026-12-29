import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function sanitizeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return "/app";
  }
  return raw;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const safeNext = sanitizeNext(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      let target = safeNext;
      const userId = data?.user?.id;
      if (userId) {
        const nextUrl = new URL(safeNext, origin);
        const planRaw = nextUrl.searchParams.get("plan");
        const plan = planRaw === "monthly" || planRaw === "yearly" ? planRaw : null;

        const { data: existingShop } = await supabase
          .from("shops")
          .select("id")
          .eq("owner_id", userId)
          .limit(1)
          .maybeSingle();

        if (existingShop && nextUrl.pathname === "/onboarding") {
          target = plan ? `/pay?plan=${plan}` : "/app";
        } else if (!existingShop && nextUrl.pathname === "/app") {
          target = plan ? `/onboarding?plan=${plan}` : "/onboarding";
        }
      }
      return NextResponse.redirect(`${origin}${target}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
