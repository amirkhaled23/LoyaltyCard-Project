import type { Metadata } from "next";
import { ContactClient } from "./ContactClient";

export const metadata: Metadata = {
  title: "Contact Us — Seal",
  description: "Questions, feedback, or setup help? Send a message to the Seal team by email.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; message?: string }>;
}) {
  const sp = await searchParams;
  const initialSubject = typeof sp?.subject === "string" ? sp.subject.slice(0, 120) : "";
  const initialMessage = typeof sp?.message === "string" ? sp.message.slice(0, 2000) : "";
  const supportEmail = (
    process.env.SUPPORT_EMAIL ||
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL ||
    "support@seal-eg.com"
  ).trim();

  return (
    <ContactClient
      initialSubject={initialSubject}
      initialMessage={initialMessage}
      supportEmail={supportEmail}
    />
  );
}
