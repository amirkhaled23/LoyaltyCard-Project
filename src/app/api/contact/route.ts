import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  message: z.string().trim().min(5).max(2000),
  subject: z.string().trim().max(120).optional(),
  company: z.string().optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "rate_limited", retryAfterSec: limit.retryAfterSec },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "invalid_input" },
      { status: 400 }
    );
  }

  const supportEmail = (
    process.env.SUPPORT_EMAIL ||
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL ||
    "support@seal-eg.com"
  ).trim();

  // Honeypot: silently accept bot submissions without sending email.
  if (parsed.data.company && parsed.data.company.trim().length > 0) {
    return NextResponse.json({ ok: true, delivered: true, supportEmail });
  }

  const { name, email, message, subject } = parsed.data;
  const subjectLine = subject
    ? `[Seal] ${subject}`
    : `[Seal Contact] ${name}`;
  const bodyText = `Name: ${name}\nEmail: ${email}\n\n${message}`;
  const mailtoUrl = `mailto:${supportEmail}?subject=${encodeURIComponent(
    subjectLine
  )}&body=${encodeURIComponent(bodyText)}`;

  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  if (resendApiKey) {
    try {
      const fromEmail = (
        process.env.CONTACT_FROM_EMAIL || "Seal <onboarding@resend.dev>"
      ).trim();
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [supportEmail],
          reply_to: email,
          subject: subjectLine,
          text: bodyText,
        }),
      });

      if (res.ok) {
        return NextResponse.json({ ok: true, delivered: true, supportEmail });
      }

      const errText = await res.text().catch(() => "");
      console.error("[contact] Resend API error:", res.status, errText);
    } catch (err) {
      console.error(
        "[contact] Resend request failed:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  return NextResponse.json({
    ok: true,
    delivered: false,
    mailtoUrl,
    supportEmail,
  });
}
