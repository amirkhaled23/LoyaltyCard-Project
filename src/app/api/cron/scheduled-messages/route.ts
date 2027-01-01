import { NextResponse } from "next/server";
import { processDueScheduledMessages } from "@/lib/scheduled-messages";
import { runBirthdayCron } from "@/lib/birthday-cron";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Scheduled messages cron (runs every 5 minutes via GitHub Actions & vercel.json).
 * Protected by CRON_SECRET Bearer token (fails closed).
 * Also performs a lightweight birthday catch-up so same-day joins after the
 * daily 09:00 UTC run still receive their birthday reward automatically.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, reason: "cron_secret_missing", processed: 0 },
      { status: 503 }
    );
  }
  const header = request.headers.get("authorization") || "";
  if (header !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const started = Date.now();
  const result = await processDueScheduledMessages({ budgetMs: 40_000 });

  let birthdaysSent = 0;
  let birthdaysFailed = 0;
  const remainingMs = Math.max(0, 48_000 - (Date.now() - started));
  if (remainingMs >= 3_000) {
    const bday = await runBirthdayCron(Math.min(8_000, remainingMs)).catch(() => ({
      sent: 0,
      failed: 0,
    }));
    birthdaysSent = bday.sent;
    birthdaysFailed = bday.failed;
  }

  return NextResponse.json({
    ...result,
    birthdaysSent,
    birthdaysFailed,
  });
}

export const POST = GET;
