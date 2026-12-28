import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import type { Language } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "الشروط — سيل كاردز",
};

const copy = {
  ar: {
    title: "الشروط",
    intro:
      "قواعد بسيطة لاستخدام الكارت، مكتوبة بلغة واضحة. مش نص قانوني.",
    sections: [
      {
        h: "الكارت للمحل اللي إنت مشترك فيه",
        p: "الكارت بيمثّل عضويتك عند محل واحد. الأختام والنقاط والمكافآت بتاعت المحل ده، ومش بتتنقل لمحل تاني.",
      },
      {
        h: "المكافأة بيسلمها المحل",
        p: "لما تكمل الكارت، المحل هو اللي بيسلّمك المكافأة. إحنا بنحسب ونعرض، ومش بنضمن توفر أي منتج بعينه.",
      },
      {
        h: "الاستخدام العادل",
        p: "ختم واحد لكل زيارة أو لكل فاتورة، حسب نظام المحل. المحل يقدر يوقف الكارت لو اتضح إنه بيتستخدم بشكل غلط.",
      },
      {
        h: "تغيير النظام",
        p: "المحل يقدر يغيّر شروط مكافآته (عدد الأختام أو سعر النقطة) في أي وقت. التغيير بيسري من يومه، ومش بيرجّع أختام اتاخدت قبل كده.",
      },
    ],
    back: "رجوع",
    privacy: "الخصوصية",
  },
  en: {
    title: "Terms",
    intro: "Simple rules for using the card, in plain language. Not a legal document.",
    sections: [
      {
        h: "The card belongs to one shop",
        p: "A card is your membership at one shop. Its stamps, points and rewards belong to that shop and do not move to another.",
      },
      {
        h: "The shop hands over the reward",
        p: "When the card is full, the shop gives you the reward. We count and display; we do not guarantee any particular item is in stock.",
      },
      {
        h: "Fair use",
        p: "One stamp per visit or per bill, as the shop runs it. A shop can stop a card that is being used to game the system.",
      },
      {
        h: "Changes",
        p: "A shop can change its reward terms (stamps needed, pounds per point) at any time. A change applies from that day and does not take back stamps already earned.",
      },
    ],
    back: "Back",
    privacy: "Privacy",
  },
};

export default async function TermsPage() {
  const cookieStore = await cookies();
  const lang: Language =
    cookieStore.get("stamp_lang")?.value === "ar" ? "ar" : "en";
  const t = copy[lang];

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-10">
      <article className="max-w-[640px] mx-auto bg-white rounded-[18px] border border-[#EAE4DC] p-6 md:p-8 space-y-5">
        <h1 className="font-display text-[24px] font-semibold text-[#1C1917]">{t.title}</h1>
        <p className="text-[14px] leading-relaxed text-[#57534E]">{t.intro}</p>
        {t.sections.map((section) => (
          <section key={section.h} className="space-y-1.5">
            <h2 className="text-[15px] font-semibold text-[#1C1917]">{section.h}</h2>
            <p className="text-[14px] leading-relaxed text-[#57534E]">{section.p}</p>
          </section>
        ))}
        <div className="flex items-center gap-4 pt-2 text-[13px] font-medium">
          <Link href="/privacy" className="text-[#A8532A] underline underline-offset-4">
            {t.privacy}
          </Link>
          <Link href="/" className="text-[#6B665F]">
            {t.back}
          </Link>
        </div>
      </article>
    </main>
  );
}
