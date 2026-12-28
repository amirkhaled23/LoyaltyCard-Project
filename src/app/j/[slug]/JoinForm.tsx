"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage, type Language } from "@/lib/i18n";

interface JoinFormProps {
  slug: string;
  brandColor: string;
  walletEnabled: boolean;
  /** stamps, points, or both - and when both, the member picks below. */
  mode: "stamps" | "points" | "both";
  egpPerPoint: number;
  pointsTarget: number;
  stampsTarget: number;
  rewardLabel: string;
}

const copy: Record<
  Language,
  {
    nameLabel: string;
    namePlaceholder: string;
    phoneLabel: string;
    errName: string;
    errPhone: string;
    errGeneric: string;
    errNetwork: string;
    loading: string;
    submitWallet: string;
    submitBrowser: string;
    openInBrowser: string;
    successWallet: string;
    askStaff: string;
    alreadyTitle: string;
    alreadyBody: string;
    consent: string;
    cardTypeLabel: string;
    stampsCard: string;
    pointsCard: string;
    stampsCardHint: (n: number, label: string) => string;
    pointsCardHint: (rate: number, target: number, label: string) => string;
  }
> = {
  en: {
    nameLabel: "Your name",
    namePlaceholder: "e.g. Ahmed Mahmoud",
    phoneLabel: "Mobile number",
    errName: "Type your name",
    errPhone: "Type your mobile number",
    errGeneric: "Something went wrong, try again",
    errNetwork: "The connection failed, try again",
    loading: "One moment…",
    submitWallet: "Add the card to my wallet",
    submitBrowser: "Open my card",
    openInBrowser: "Open the card in the browser",
    successWallet:
      "Done. Your card is in your wallet, and the staff will stamp it on every visit.",
    askStaff: "Open my card at the counter",
    alreadyTitle: "You're already a member here",
    alreadyBody:
      "Your card is still yours. Open it from Apple or Google Wallet, or ask the staff to open it for you at the counter.",
    consent: "By joining, this shop keeps your name, number and visits. Details in",
    cardTypeLabel: "Which card do you want?",
    stampsCard: "Stamp card",
    pointsCard: "Points card",
    stampsCardHint: (n, label) => `${n} visits and ${label} is yours.`,
    pointsCardHint: (rate, target, label) =>
      `1 point for every ${rate} EGP. ${target} points and ${label} is yours.`,
  },
  ar: {
    nameLabel: "اسمك",
    namePlaceholder: "مثال: أحمد محمود",
    phoneLabel: "رقم الموبايل",
    errName: "اكتب اسمك",
    errPhone: "اكتب رقم موبايلك",
    errGeneric: "حصلت مشكلة، جرّب تاني",
    errNetwork: "النت فيه مشكلة، جرّب تاني",
    loading: "لحظة...",
    submitWallet: "أضف الكارت للمحفظة",
    submitBrowser: "افتح الكارت",
    openInBrowser: "افتح الكارت في المتصفح",
    successWallet: "تمام. كارتك بقى في محفظتك، والموظف هيدوس ستامب كل زيارة.",
    askStaff: "افتح كارتك من الكاشير",
    alreadyTitle: "انت مسجل عندنا بالفعل",
    alreadyBody:
      "كارتك زي ما هو. افتحه من محفظة Apple أو Google، أو اطلب من الموظف يفتحهولك من الكاشير.",
    consent: "بالتسجيل، المحل ده بيحتفظ باسمك ورقمك وزياراتك. التفاصيل في",
    cardTypeLabel: "عايز أنهي كارت؟",
    stampsCard: "كارت الستامبس",
    pointsCard: "كارت النقاط",
    stampsCardHint: (n, label) => `${n} زيارة و${label} يبقى ليك.`,
    pointsCardHint: (rate, target, label) =>
      `نقطة كل ${rate} جنيه. ${target} نقطة و${label} يبقى ليك.`,
  },
};

export function JoinForm({
  slug,
  brandColor,
  walletEnabled,
  mode,
  egpPerPoint,
  pointsTarget,
  stampsTarget,
  rewardLabel,
}: JoinFormProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  // Only used when the shop offers both cards.
  const [picked, setPicked] = useState<"stamps" | "points">("stamps");
  // handleSubmit's own argument is called mode too, so the card type is settled
  // here once, outside it.
  const cardProgram: "stamps" | "points" = mode === "both" ? picked : mode;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successCardPath, setSuccessCardPath] = useState<string | null>(null);
  // The number typed already belongs to a member: say so, and never hand the
  // card over from here. Proving the number is the counter's job.
  const [alreadyMember, setAlreadyMember] = useState(false);

  async function handleSubmit(mode: "wallet" | "browser") {
    setError(null);
    if (!name.trim()) {
      setError(t.errName);
      return;
    }
    if (!phone.trim()) {
      setError(t.errPhone);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name: name.trim(),
          phone: phone.trim(),
          program: cardProgram,
        }),
      });
      const data = (await res.json()) as {
        cardPath?: string;
        saveUrl?: string | null;
        already_member?: boolean;
        existing?: boolean;
        error?: string;
      };

      if (res.ok && data.already_member) {
        setAlreadyMember(true);
        setLoading(false);
        return;
      }

      // This device already holds the card (the cookie came back with the
      // request), so a member who removed their pass is not stuck here.
      if (res.ok && data.cardPath && data.existing) {
        router.push(data.cardPath);
        return;
      }

      if (!res.ok || !data.cardPath) {
        setError(data.error || t.errGeneric);
        setLoading(false);
        return;
      }

      if (mode === "wallet" && walletEnabled && data.saveUrl) {
        setSuccessCardPath(data.cardPath);
        window.location.href = data.saveUrl;
        return;
      }

      router.push(data.cardPath);
    } catch {
      setError(t.errNetwork);
      setLoading(false);
    }
  }

  if (alreadyMember) {
    return (
      <div className="space-y-4">
        <h2 className="text-[18px] font-semibold text-[#1C1917]">
          {t.alreadyTitle}
        </h2>
        <p className="text-[15px] leading-relaxed text-[#57534E]">
          {t.alreadyBody}
        </p>
        {/* A real way out: the counter can open the card for whoever owns the
            number, which is the only place the number can be proven. */}
        <a
          href={`/s/${slug}`}
          className="w-full h-[52px] rounded-[14px] flex items-center justify-center text-white text-[16px] font-semibold"
          style={{ backgroundColor: brandColor }}
        >
          {t.askStaff}
        </a>
      </div>
    );
  }

  if (successCardPath) {
    return (
      <div className="space-y-4">
        <p className="text-[16px] font-medium text-[#1C1917]">{t.successWallet}</p>
        <button
          type="button"
          onClick={() => router.push(successCardPath)}
          className="w-full h-[56px] rounded-[16px] text-white text-[17px] font-semibold"
          style={{ backgroundColor: brandColor }}
        >
          {t.openInBrowser}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void handleSubmit(walletEnabled ? "wallet" : "browser");
      }}
      className="space-y-4"
    >
      {mode === "both" && (
        <div className="space-y-2">
          <span className="block text-[14px] font-medium text-[#1C1917]">
            {t.cardTypeLabel}
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(["stamps", "points"] as const).map((option) => {
              const active = picked === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setPicked(option)}
                  aria-pressed={active}
                  className="text-right rounded-[16px] border p-3 transition-colors"
                  style={{
                    borderColor: active ? brandColor : "#EAE4DC",
                    backgroundColor: active ? "#FBF8F4" : "#FFFFFF",
                    boxShadow: active ? `inset 0 0 0 1px ${brandColor}` : undefined,
                  }}
                >
                  <span className="block text-[15px] font-semibold text-[#1C1917]">
                    {option === "stamps" ? t.stampsCard : t.pointsCard}
                  </span>
                  <span className="block text-[12px] leading-snug text-[#57534E] mt-1">
                    {option === "stamps"
                      ? t.stampsCardHint(stampsTarget, rewardLabel)
                      : t.pointsCardHint(egpPerPoint, pointsTarget, rewardLabel)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <label
          htmlFor="join-name"
          className="block text-[14px] font-medium text-[#1C1917] mb-1.5"
        >
          {t.nameLabel}
        </label>
        <input
          id="join-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] text-[16px] text-[#1C1917] focus:outline-2 focus:outline-[#A8532A]"
          placeholder={t.namePlaceholder}
        />
      </div>

      <div>
        <label
          htmlFor="join-phone"
          className="block text-[14px] font-medium text-[#1C1917] mb-1.5"
        >
          {t.phoneLabel}
        </label>
        <input
          id="join-phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          required
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          // The digits stay left-to-right, but the number starts under its own
          // label: on the right in Arabic, on the left in English.
          className={`w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] text-[16px] text-[#1C1917] tabular-nums focus:outline-2 focus:outline-[#A8532A] ${
            lang === "ar" ? "text-right" : "text-left"
          }`}
          placeholder="01012345678"
        />
      </div>

      {error && (
        <p className="text-[14px] text-[#C0362C] font-medium" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full h-[56px] rounded-[16px] text-white text-[17px] font-semibold transition-opacity duration-150 ease-out disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ backgroundColor: brandColor }}
      >
        {loading ? t.loading : walletEnabled ? t.submitWallet : t.submitBrowser}
      </button>

      <p className="text-[11.5px] leading-relaxed text-[#8C8780] text-center">
        {t.consent}{" "}
        <a href="/privacy" className="underline underline-offset-2">
          {lang === "ar" ? "الخصوصية" : "Privacy"}
        </a>
        {" · "}
        <a href="/terms" className="underline underline-offset-2">
          {lang === "ar" ? "الشروط" : "Terms"}
        </a>
      </p>

      {walletEnabled && (
        <button
          type="button"
          disabled={loading}
          onClick={() => void handleSubmit("browser")}
          className="w-full min-h-[48px] text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] underline underline-offset-4"
        >
          {t.openInBrowser}
        </button>
      )}
    </form>
  );
}
