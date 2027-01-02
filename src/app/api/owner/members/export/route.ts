import { createClient, createAdminClient } from "@/lib/supabase/server";
import { memberBalance, shopUnit } from "@/lib/loyalty";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** One cell, safe for Excel (neutralizes CSV formula injection) and text editors. */
function cell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * The shop's member list as a CSV. Owners keep their customers when they leave
 * a platform, and a list they can open in Excel is the version they ask for.
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response("unauthorized", { status: 401 });
  }

  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("id, name, slug, loyalty_mode, reward_target, points_target")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) {
    return new Response("no shop", { status: 404 });
  }

  let members: Array<{
    id: string;
    name: string;
    phone: string;
    stamps: number;
    points: number | null;
    created_at: string | null;
    last_visit_at: string | null;
    birthday_mmdd?: string | null;
  }> = [];

  const { data: fullMembers, error: memErr } = await admin
    .from("members")
    .select("id, name, phone, stamps, points, created_at, last_visit_at, birthday_mmdd")
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: true });

  if (memErr) {
    const { data: fallbackMembers } = await admin
      .from("members")
      .select("id, name, phone, stamps, points, created_at, last_visit_at")
      .eq("shop_id", shop.id)
      .order("created_at", { ascending: true });
    members = (fallbackMembers as typeof members | null) || [];
  } else {
    members = (fullMembers as typeof members | null) || [];
  }

  // Fall back to the latest stamp/redeem event when last_visit_at was never
  // populated (for example, older points-mode visits before this fix).
  const { data: events } = await admin
    .from("stamp_events")
    .select("member_id, created_at")
    .eq("shop_id", shop.id)
    .in("kind", ["stamp", "redeem"])
    .order("created_at", { ascending: false });

  const latestVisitByMember = new Map<string, string>();
  for (const ev of events || []) {
    if (ev.member_id && ev.created_at && !latestVisitByMember.has(ev.member_id)) {
      latestVisitByMember.set(ev.member_id, ev.created_at);
    }
  }

  // The column is named after the shop's own unit, so a points export is not
  // labelled stamps and a stamps export is not labelled points.
  const { unit } = shopUnit(shop);
  const rows = [
    ["name", "phone", unit, "birthday", "joined", "last_visit"].map(cell).join(","),
    ...members.map((m) => {
      const lastVisit = m.last_visit_at || latestVisitByMember.get(m.id) || null;
      return [
        m.name,
        m.phone,
        memberBalance(m, unit),
        m.birthday_mmdd || "",
        m.created_at ? new Date(m.created_at).toISOString() : "",
        lastVisit ? new Date(lastVisit).toISOString() : "",
      ]
        .map(cell)
        .join(",");
    }),
  ];

  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `${shop.slug || "members"}-${stamp}.csv`;
  return new Response(`\uFEFF${rows.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
