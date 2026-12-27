import { createClient, createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** One cell, safe for Excel and for anyone opening it in a text editor. */
function cell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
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
    .select("id, name, slug")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) {
    return new Response("no shop", { status: 404 });
  }

  const { data: members } = await admin
    .from("members")
    .select("name, phone, stamps, created_at, last_visit_at")
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: true });

  const rows = [
    ["name", "phone", "stamps", "joined", "last_visit"].map(cell).join(","),
    ...(members || []).map((m) =>
      [
        m.name,
        m.phone,
        m.stamps,
        m.created_at ? new Date(m.created_at).toISOString() : "",
        m.last_visit_at ? new Date(m.last_visit_at).toISOString() : "",
      ]
        .map(cell)
        .join(",")
    ),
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
