"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { SealMark } from "@/components/SealMark";

const copy = {
  en: {
    brand: "Seal",
    navSignIn: "Sign in",
    navStartTrial: "Start Free Trial",
    title: "Contact Us",
    subtitle:
      "Have a question, feedback, or need help setting up? We'd love to hear from you.",
    nameLabel: "Name",
    namePlaceholder: "Your full name",
    emailLabel: "Email",
    emailPlaceholder: "your.email@example.com",
    messageLabel: "How can we help you?",
    messagePlaceholder: "Describe your question or issue...",
    submit: "Send message",
    sending: "Sending…",
    errName: "Please enter your name (at least 2 characters).",
    errEmail: "Please enter a valid email address.",
    errMessage: "Please describe your question or issue (at least 5 characters).",
    errRateLimit: "Too many messages sent. Please wait a few minutes and try again.",
    errGeneric: "Could not send your message. Please try again or email us directly.",
    sentTitle: "Message sent",
    sentBody: (email: string) =>
      `Thanks for reaching out! We sent your message to ${email} and will reply soon.`,
    mailtoTitle: "Ready to send by email",
    mailtoBody:
      "Your email app has been opened with your message ready to send.",
    openMailApp: "Open email app",
    copyEmail: "Copy email",
    copied: "Copied",
    sendAnother: "Send another message",
    backHome: "Back to home",
    directEmailLabel: "Email us directly:",
  },
  ar: {
    brand: "سيل",
    navSignIn: "دخول",
    navStartTrial: "ابدأ التجربة المجانية",
    title: "تواصل معنا",
    subtitle:
      "عندك سؤال، ملاحظة، أو محتاج مساعدة في التجهيز؟ ابعتلنا وهنرد عليك على الإيميل.",
    nameLabel: "الاسم",
    namePlaceholder: "اسمك الكامل",
    emailLabel: "البريد الإلكتروني",
    emailPlaceholder: "your.email@example.com",
    messageLabel: "نقدر نساعدك إزاي؟",
    messagePlaceholder: "اكتب سؤالك أو مشكلتك...",
    submit: "ابعت الرسالة",
    sending: "جاري الإرسال…",
    errName: "اكتب اسمك (حرفين على الأقل).",
    errEmail: "اكتب بريد إلكتروني صحيح.",
    errMessage: "اكتب سؤالك أو مشكلتك (5 حروف على الأقل).",
    errRateLimit: "بعت رسايل كتير في وقت قصير. استنى كام دقيقة وجرّب تاني.",
    errGeneric: "مقدرناش نبعت الرسالة دلوقتي. جرّب تاني أو ابعتلنا على الإيميل مباشرة.",
    sentTitle: "تم إرسال رسالتك",
    sentBody: (email: string) =>
      `شكرًا لتواصلك معانا! رسالتك وصلت على ${email} وهنرد عليك قريب.`,
    mailtoTitle: "رسالتك جاهزة للإرسال بالإيميل",
    mailtoBody: "اتفتح برنامج الإيميل عندك ورسالتك جاهزة للإرسال.",
    openMailApp: "افتح برنامج الإيميل",
    copyEmail: "نسخ الإيميل",
    copied: "تم النسخ",
    sendAnother: "ابعت رسالة تانية",
    backHome: "الرجوع للرئيسية",
    directEmailLabel: "أو ابعتلنا مباشرة على:",
  },
} as const;

export function ContactClient({
  initialSubject,
  initialMessage,
  supportEmail,
}: {
  initialSubject: string;
  initialMessage: string;
  supportEmail: string;
}) {
  const { lang } = useLanguage();
  const t = copy[lang];

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState(initialMessage);
  const [company, setCompany] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    message?: string;
    form?: string;
  }>({});
  const [result, setResult] = useState<
    | { kind: "delivered"; email: string }
    | { kind: "mailto"; mailtoUrl: string; email: string }
    | null
  >(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    document.title = lang === "ar" ? "تواصل معنا — سيل" : "Contact Us — Seal";
  }, [lang]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  async function handleCopyEmail(target: string) {
    try {
      await navigator.clipboard?.writeText(target);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked; the email text is still visible and clickable.
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    const nextErrors: {
      name?: string;
      email?: string;
      message?: string;
    } = {};

    if (cleanName.length < 2) nextErrors.name = t.errName;
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = t.errEmail;
    }
    if (cleanMessage.length < 5) nextErrors.message = t.errMessage;

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          message: cleanMessage,
          ...(initialSubject ? { subject: initialSubject } : {}),
          company,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        delivered?: boolean;
        mailtoUrl?: string;
        supportEmail?: string;
        error?: string;
      };

      if (res.status === 429) {
        setFieldErrors({ form: t.errRateLimit });
        return;
      }

      if (!res.ok || !data.ok) {
        setFieldErrors({ form: t.errGeneric });
        return;
      }

      const targetEmail = data.supportEmail || supportEmail;
      if (data.delivered) {
        setResult({ kind: "delivered", email: targetEmail });
        return;
      }

      const mailtoUrl =
        data.mailtoUrl ||
        `mailto:${targetEmail}?subject=${encodeURIComponent(
          initialSubject ? `[Seal] ${initialSubject}` : `[Seal Contact] ${cleanName}`
        )}&body=${encodeURIComponent(
          `Name: ${cleanName}\nEmail: ${cleanEmail}\n\n${cleanMessage}`
        )}`;

      setResult({ kind: "mailto", mailtoUrl, email: targetEmail });
      window.location.href = mailtoUrl;
    } catch {
      setFieldErrors({ form: t.errGeneric });
    } finally {
      setBusy(false);
    }
  }

  function resetForm() {
    setResult(null);
    setFieldErrors({});
    setName("");
    setEmail("");
    setMessage(initialMessage);
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#F7F3EF] text-[#24211F]">
      <header className="sticky top-0 z-20 px-3 pt-3 md:px-5 md:pt-4">
        <div className="max-w-5xl mx-auto rounded-[16px] bg-white border border-[#E7DFD6] shadow-[0_1px_2px_rgba(36,33,31,0.05)] px-4 md:px-6 h-16 flex items-center justify-between gap-2">
          <Link href="/" className="inline-flex items-center gap-2.5 min-h-[44px]">
            <SealMark className="w-9 h-9 rounded-[11px]" priority />
            <span className="font-display text-[20px] font-bold text-[#24211F]">
              {t.brand}
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageToggle />
            <Link
              href="/login"
              className="h-11 px-3 inline-flex items-center text-[14px] font-medium text-[#5C554E] hover:text-[#24211F] transition-colors"
            >
              {t.navSignIn}
            </Link>
            <Link
              href="/login?mode=signup"
              className="hidden sm:inline-flex h-11 px-4 items-center rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14px] font-semibold transition-colors"
            >
              {t.navStartTrial}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full px-5 py-12 md:py-16 flex flex-col items-center justify-center">
        <section className="w-full max-w-[520px] bg-white rounded-[24px] border border-[#E7DFD6] p-7 sm:p-9 shadow-[0_8px_28px_rgba(36,33,31,0.06)] space-y-6">
          <div className="text-center space-y-2">
            <h1 className="font-display text-[30px] sm:text-[34px] font-bold tracking-[-0.02em] leading-[1.2] text-[#24211F]">
              {t.title}
            </h1>
            <p className="text-[15px] leading-[1.6] text-[#5C554E] max-w-[40ch] mx-auto">
              {t.subtitle}
            </p>
          </div>

          {result?.kind === "delivered" ? (
            <div className="space-y-5 text-center py-2">
              <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m5 12 5 5L20 7" />
                </svg>
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display text-[20px] font-bold text-[#24211F]">
                  {t.sentTitle}
                </h2>
                <p className="text-[14.5px] leading-[1.6] text-[#5C554E]">
                  {t.sentBody(result.email)}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 h-12 px-5 rounded-[12px] border border-[#E7DFD6] bg-white hover:bg-[#F7F3EF] text-[#24211F] text-[14.5px] font-semibold cursor-pointer transition-colors"
                >
                  {t.sendAnother}
                </button>
                <Link
                  href="/"
                  className="flex-1 h-12 px-5 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14.5px] font-semibold inline-flex items-center justify-center transition-colors"
                >
                  {t.backHome}
                </Link>
              </div>
            </div>
          ) : result?.kind === "mailto" ? (
            <div className="space-y-4">
              <div
                role="status"
                className="rounded-[16px] border border-[#E7DFD6] bg-[#F7F3EF] p-5 space-y-2 text-center"
              >
                <h2 className="font-display text-[19px] font-bold text-[#24211F]">
                  {t.mailtoTitle}
                </h2>
                <p className="text-[14px] leading-[1.6] text-[#5C554E]">
                  {t.mailtoBody}
                </p>
                <p className="text-[14px] font-semibold text-[#24211F]" dir="ltr">
                  {result.email}
                </p>
              </div>
              <a
                href={result.mailtoUrl}
                className="w-full h-12 px-5 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold inline-flex items-center justify-center transition-colors"
              >
                {t.openMailApp}
              </a>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyEmail(result.email)}
                  className="flex-1 h-11 px-4 rounded-[12px] border border-[#E7DFD6] bg-white hover:bg-[#F7F3EF] text-[#24211F] text-[14px] font-semibold cursor-pointer transition-colors"
                >
                  {copied ? t.copied : t.copyEmail}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 h-11 px-4 rounded-[12px] border border-[#E7DFD6] bg-white hover:bg-[#F7F3EF] text-[#5C554E] text-[14px] font-semibold cursor-pointer transition-colors"
                >
                  {t.sendAnother}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Honeypot field for bots */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="contact-company">Company</label>
                <input
                  id="contact-company"
                  type="text"
                  name="company"
                  tabIndex={-1}
                  autoComplete="off"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-[14px] font-medium text-[#24211F] mb-1.5"
                >
                  {t.nameLabel}
                </label>
                <input
                  id="contact-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  aria-invalid={fieldErrors.name ? true : undefined}
                  aria-describedby={fieldErrors.name ? "contact-name-error" : undefined}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((p) => ({ ...p, name: undefined }));
                    }
                  }}
                  placeholder={t.namePlaceholder}
                  className={`w-full h-12 px-4 rounded-[12px] border bg-[#F7F3EF] text-[15px] text-[#24211F] placeholder:text-[#78716C] focus:outline-2 focus:outline-[#A8532A] ${
                    fieldErrors.name ? "border-[#C0362C]" : "border-[#E7DFD6]"
                  }`}
                />
                {fieldErrors.name && (
                  <p
                    id="contact-name-error"
                    role="alert"
                    className="mt-1 text-[12.5px] font-medium text-[#C0362C]"
                  >
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-[14px] font-medium text-[#24211F] mb-1.5"
                >
                  {t.emailLabel}
                </label>
                <input
                  id="contact-email"
                  type="email"
                  autoComplete="email"
                  dir="ltr"
                  value={email}
                  aria-invalid={fieldErrors.email ? true : undefined}
                  aria-describedby={fieldErrors.email ? "contact-email-error" : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((p) => ({ ...p, email: undefined }));
                    }
                  }}
                  placeholder={t.emailPlaceholder}
                  className={`w-full h-12 px-4 rounded-[12px] border bg-[#F7F3EF] text-[15px] text-[#24211F] placeholder:text-[#78716C] focus:outline-2 focus:outline-[#A8532A] ${
                    fieldErrors.email ? "border-[#C0362C]" : "border-[#E7DFD6]"
                  }`}
                />
                {fieldErrors.email && (
                  <p
                    id="contact-email-error"
                    role="alert"
                    className="mt-1 text-[12.5px] font-medium text-[#C0362C]"
                  >
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-[14px] font-medium text-[#24211F] mb-1.5"
                >
                  {t.messageLabel}
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  aria-invalid={fieldErrors.message ? true : undefined}
                  aria-describedby={fieldErrors.message ? "contact-message-error" : undefined}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (fieldErrors.message) {
                      setFieldErrors((p) => ({ ...p, message: undefined }));
                    }
                  }}
                  placeholder={t.messagePlaceholder}
                  className={`w-full px-4 py-3 rounded-[12px] border bg-[#F7F3EF] text-[15px] leading-relaxed text-[#24211F] placeholder:text-[#78716C] resize-y focus:outline-2 focus:outline-[#A8532A] ${
                    fieldErrors.message ? "border-[#C0362C]" : "border-[#E7DFD6]"
                  }`}
                />
                {fieldErrors.message && (
                  <p
                    id="contact-message-error"
                    role="alert"
                    className="mt-1 text-[12.5px] font-medium text-[#C0362C]"
                  >
                    {fieldErrors.message}
                  </p>
                )}
              </div>

              {fieldErrors.form && (
                <p role="alert" className="text-[13px] font-medium text-[#C0362C]">
                  {fieldErrors.form}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full h-12 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold cursor-pointer disabled:opacity-60 transition-colors"
              >
                {busy ? t.sending : t.submit}
              </button>
            </form>
          )}
        </section>

        <div className="w-full max-w-[520px] mt-6 flex flex-wrap items-center justify-between gap-3 text-[13.5px] text-[#5C554E]">
          <Link href="/" className="font-medium hover:text-[#24211F] transition-colors">
            {lang === "ar" ? `→ ${t.backHome}` : `← ${t.backHome}`}
          </Link>
          <p className="flex items-center gap-1.5">
            <span>{t.directEmailLabel}</span>
            <a
              href={`mailto:${supportEmail}`}
              className="font-medium text-[#24211F] underline underline-offset-4 hover:text-[#A8532A] transition-colors"
            >
              <bdi dir="ltr">{supportEmail}</bdi>
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
