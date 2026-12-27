import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { markInvoicePaid } from "@/lib/billing";

export const dynamic = "force-dynamic";

/**
 * The one screen that confirms money. No notifications, no webhooks: open it on
 * a phone, see the invoices waiting, match the reference against the transfer,
 * and mark the one you found paid. The password is BILLING_ADMIN_KEY.
 */
const COOKIE = "stamp_admin";

function adminKey(): string {
  return process.env.BILLING_ADMIN_KEY || "";
}

async function isSignedIn(): Promise<boolean> {
  const key = adminKey();
  if (!key) return false;
  const store = await cookies();
  return store.get(COOKIE)?.value === key;
}

async function signIn(formData: FormData) {
  "use server";
  const typed = String(formData.get("password") || "");
  const key = process.env.BILLING_ADMIN_KEY || "";
  if (!key || typed !== key) {
    redirect("/admin?wrong=1");
  }
  const store = await cookies();
  store.set(COOKIE, key, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/admin",
    maxAge: 60 * 60 * 12,
  });
  redirect("/admin");
}

async function signOut() {
  "use server";
  const store = await cookies();
  store.delete(COOKIE);
  redirect("/admin");
}

async function confirmPaid(formData: FormData) {
  "use server";
  const key = process.env.BILLING_ADMIN_KEY || "";
  const store = await cookies();
  if (!key || store.get(COOKIE)?.value !== key) {
    redirect("/admin");
  }
  const invoiceId = String(formData.get("invoiceId") || "");
  if (invoiceId) {
    await markInvoicePaid(invoiceId);
    revalidatePath("/admin");
  }
}

const PLAN_LABEL: Record<string, string> = {
  monthly: "Monthly",
  yearly: "Yearly",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ wrong?: string }>;
}) {
  const signedIn = await isSignedIn();

  if (!signedIn) {
    const { wrong } = await searchParams;
    return (
      <main className="min-h-dvh bg-[#FBF8F4] px-5 py-10">
        <form
          action={signIn}
          className="mx-auto w-full max-w-[380px] bg-white rounded-[20px] border border-[#EAE4DC] p-6 space-y-4"
        >
          <h1 className="font-display text-[20px] font-bold text-[#1C1917]">
            Billing admin
          </h1>
          <input
            name="password"
            type="password"
            placeholder="Admin key"
            autoComplete="current-password"
            className="w-full h-12 px-4 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[15px]"
          />
          {wrong && (
            <p className="text-[13px] font-medium text-[#C0362C]">Wrong key.</p>
          )}
          <button
            type="submit"
            className="w-full h-12 rounded-[12px] bg-[#1C1917] text-white text-[15px] font-semibold"
          >
            Open
          </button>
        </form>
      </main>
    );
  }

  const admin = createAdminClient();
  const { data: rows } = await admin
    .from("invoices")
    .select(
      "id, plan_id, amount_egp, method, reference, status, created_at, shops(name, slug)"
    )
    .in("status", ["draft", "sent"])
    .order("created_at", { ascending: true });

  const invoices = (rows || []) as unknown as {
    id: string;
    plan_id: string;
    amount_egp: number;
    method: string;
    reference: string | null;
    status: string;
    created_at: string;
    shops?: { name?: string; slug?: string } | { name?: string; slug?: string }[];
  }[];

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-4 py-6">
      <div className="mx-auto w-full max-w-[720px] space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-[22px] font-bold text-[#1C1917]">
            Waiting for money
          </h1>
          <form action={signOut}>
            <button
              type="submit"
              className="h-9 px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold text-[#57534E]"
            >
              Sign out
            </button>
          </form>
        </div>

        {invoices.length === 0 && (
          <p className="bg-white rounded-[16px] border border-[#EAE4DC] p-5 text-[14px] text-[#57534E]">
            Nothing waiting. Every invoice is settled.
          </p>
        )}

        {invoices.map((invoice) => {
          const shop = Array.isArray(invoice.shops)
            ? invoice.shops[0]
            : invoice.shops;
          return (
            <section
              key={invoice.id}
              className="bg-white rounded-[16px] border border-[#EAE4DC] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[16px] font-bold text-[#1C1917] truncate">
                    {shop?.name || "Unknown shop"}
                  </p>
                  <p className="text-[12.5px] text-[#57534E]">
                    {PLAN_LABEL[invoice.plan_id] || invoice.plan_id} ·{" "}
                    {invoice.method === "vodafone_cash"
                      ? "Vodafone Cash"
                      : invoice.method === "instapay"
                      ? "InstaPay"
                      : invoice.method}
                  </p>
                </div>
                <p className="font-display text-[20px] font-bold text-[#A8532A] tabular-nums shrink-0">
                  {invoice.amount_egp} EGP
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="text-[#57534E]">Reference</span>
                <span className="font-mono font-semibold text-[#1C1917]" dir="ltr">
                  {invoice.reference || "— not given yet"}
                </span>
              </div>

              <form action={confirmPaid}>
                <input type="hidden" name="invoiceId" value={invoice.id} />
                <button
                  type="submit"
                  className="w-full h-11 rounded-[12px] bg-[#1C1917] text-white text-[14px] font-semibold"
                >
                  Mark paid
                </button>
              </form>
            </section>
          );
        })}
      </div>
    </main>
  );
}
