import { createAdminClient } from "@/lib/supabase/server";

export type VisitKind = "stamp" | "redeem" | "join" | "undo";

/**
 * Best-effort visit log. Never throws: if the `visits` migration has not been
 * applied yet, stamping, redeeming and joining must keep working.
 */
export async function recordVisit(input: {
  shopId: string;
  memberId: string;
  kind: VisitKind;
  staffLabel?: string | null;
}): Promise<void> {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("visits").insert({
      shop_id: input.shopId,
      member_id: input.memberId,
      kind: input.kind,
      staff_label: input.staffLabel ?? null,
    });
    if (error) {
      console.error("[visits] insert failed:", error.message);
    }
  } catch (err) {
    console.error("[visits] insert threw:", err);
  }
}
