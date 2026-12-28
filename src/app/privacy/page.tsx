import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import type { Language } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "الخصوصية — سيل كاردز",
};

const copy = {
  ar: {
    title: "الخصوصية",
    intro:
      "الصفحة دي بتقول ببساطة إيه اللي بيتخزن عنك لما تاخد كارت من محل، ومين بيشوفه. مكتوبة بلغة واضحة، مش نص قانوني.",
    sections: [
      {
        h: "إيه اللي بنخزنه",
        p: "اسمك، رقم موبايلك، عدد زياراتك وأختامك أو نقاطك عند المحل ده، وتاريخ آخر زيارة. مفيش حاجة تانية: مش بناخد إيميلك ولا عنوانك ولا بيانات كارت دفع.",
      },
      {
        h: "مين بيشوفه",
        p: "صاحب المحل والموظفين اللي بيدوّسوا الأختام. إحنا بنشغّل النظام بس، ومش بنبيع بياناتك ولا بنشاركها مع محلات تانية.",
      },
      {
        h: "المحفظة",
        p: "لو ضفت الكارت لمحفظة موبايلك، الكارت نفسه بيتخزن على جهازك عند Apple أو Google، والمحل بيقدر يبعتلك رسالة على الكارت ده.",
      },
      {
        h: "حذف بياناتك",
        p: "لو عايز بياناتك تتمسح، كلّم المحل. صاحب المحل بيقدر يمسح الكارت وكل زياراته من لوحة التحكم.",
      },
    ],
    back: "رجوع",
    terms: "الشروط",
  },
  en: {
    title: "Privacy",
    intro:
      "A plain-language note on what a shop keeps about you when you take a card, and who can see it. Not a legal document.",
    sections: [
      {
        h: "What is stored",
        p: "Your name, your mobile number, your visits and stamps or points at that shop, and the date of your last visit. Nothing else: no email, no address, no card details.",
      },
      {
        h: "Who can see it",
        p: "The shop owner and the staff who stamp cards. We run the system; we do not sell your data or share it with other shops.",
      },
      {
        h: "The wallet card",
        p: "If you add the card to your phone's wallet, the card itself lives on your device with Apple or Google, and the shop can send you a message on that card.",
      },
      {
        h: "Deleting your data",
        p: "To have your data removed, ask the shop. The owner can delete the card and all its visits from their dashboard.",
      },
    ],
    back: "Back",
    terms: "Terms",
  },
};

export default async function PrivacyPage() {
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
          <Link href="/terms" className="text-[#A8532A] underline underline-offset-4">
            {t.terms}
          </Link>
          <Link href="/" className="text-[#6B665F]">
            {t.back}
          </Link>
        </div>
      </article>
    </main>
  );
}
