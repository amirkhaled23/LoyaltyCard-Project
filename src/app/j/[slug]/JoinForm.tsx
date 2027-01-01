"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage, type Language } from "@/lib/i18n";
import { normalizePhone } from "@/lib/phone";
import { textOnBrand } from "@/lib/color";
import { BidiText } from "@/components/BidiText";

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
  referralToken?: string;
  birthdayEnabled?: boolean;
}

const copy: Record<
  Language,
  {
    nameLabel: string;
    namePlaceholder: string;
    phoneLabel: string;
    errName: string;
    errPhone: string;
    errPhoneInvalid: string;
    errGeneric: string;
    errNetwork: string;
    loading: string;
    submitWallet: string;
    submitBrowser: string;
    tryAnotherNumber: string;
    walletHint: string;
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
    errPhoneInvalid: "Enter a valid mobile number (at least 10 digits)",
    errGeneric: "Something went wrong, try again",
    errNetwork: "The connection failed, try again",
    loading: "One moment…",
    submitWallet: "Create my card",
    submitBrowser: "Open my card",
    tryAnotherNumber: "Try another number",
    walletHint: "Works with Apple Wallet & Google Wallet — no app needed",
    alreadyTitle: "You're already a member here",
    alreadyBody:
      "Your card is still yours. Open it from Apple or Google Wallet, or show your mobile number to staff at the counter to reopen it.",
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
    errPhoneInvalid: "رقم الموبايل مش مظبوط — لازم يكون ١٠ أرقام على الأقل",
    errGeneric: "حصلت مشكلة، جرّب تاني",
    errNetwork: "النت فيه مشكلة، جرّب تاني",
    loading: "لحظة...",
    submitWallet: "اعمل كارتك",
    submitBrowser: "افتح الكارت",
    tryAnotherNumber: "جرّب رقم تاني",
    walletHint: "شغال مع Apple Wallet و Google Wallet — من غير تطبيق",
    alreadyTitle: "انت مسجل عندنا بالفعل",
    alreadyBody:
      "كارتك زي ما هو. افتحه من محفظة Apple أو Google، أو قول رقم موبايلك للموظف عند الكاشير يفتحهولك.",
    consent: "بالتسجيل، المحل ده بيحتفظ باسمك ورقمك وزياراتك. التفاصيل في",
    cardTypeLabel: "عايز أنهي كارت؟",
    stampsCard: "كارت الأختام",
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
  referralToken,
  birthdayEnabled = false,
}: JoinFormProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  // Only used when the shop offers both cards.
  const [picked, setPicked] = useState<"stamps" | "points">("stamps");
  // The card type is settled here once, outside the submit.
  const cardProgram: "stamps" | "points" = mode === "both" ? picked : mode;
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    phone?: string;
    form?: string;
  }>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  // The number typed already belongs to a member: say so, and never hand the
  // card over from here. Proving the number is the counter's job.
  const [alreadyMember, setAlreadyMember] = useState(false);
  const onBrand = textOnBrand(brandColor);

  async function handleSubmit() {
    setFieldErrors({});
    if (!name.trim()) {
      setFieldErrors({ name: t.errName });
      nameRef.current?.focus();
      return;
    }
    if (!phone.trim()) {
      setFieldErrors({ phone: t.errPhone });
      phoneRef.current?.focus();
      return;
    }
    if (!normalizePhone(phone.trim())) {
      setFieldErrors({ phone: t.errPhoneInvalid });
      phoneRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const birthdayMmDd =
        birthMonth && birthDay
          ? `${birthMonth.padStart(2, "0")}-${birthDay.padStart(2, "0")}`
          : undefined;
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name: name.trim(),
          phone: phone.trim(),
          program: cardProgram,
          ...(referralToken ? { ref: referralToken } : {}),
          ...(birthdayMmDd ? { birthday_mmdd: birthdayMmDd } : {}),
        }),
      });
      const data = (await res.json()) as {
        cardPath?: string;
        saveUrl?: string | null;
        already_member?: boolean;
        existing?: boolean;
        error?: string;
        field?: string;
        code?: string;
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
        if (data.code === "invalid_phone" || data.field === "phone") {
          setFieldErrors({ phone: t.errPhoneInvalid });
          phoneRef.current?.focus();
        } else if (data.code === "invalid_name" || data.field === "name") {
          setFieldErrors({ name: t.errName });
          nameRef.current?.focus();
        } else {
          setFieldErrors({ form: data.error || t.errGeneric });
        }
        setLoading(false);
        return;
      }

      // One page, no step in the middle: the card page opens with the wallet
      // button for this device and the card underneath it.
      router.push(data.cardPath);
    } catch {
      setFieldErrors({ form: t.errNetwork });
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
          <BidiText text={t.alreadyBody} lang={lang} />
        </p>
        <button
          type="button"
          onClick={() => {
            setAlreadyMember(false);
            setFieldErrors({});
            setTimeout(() => phoneRef.current?.focus(), 0);
          }}
          className="w-full h-[52px] rounded-[14px] flex items-center justify-center text-[16px] font-semibold border border-[#EAE4DC] bg-[#FBF8F4] text-[#1C1917] hover:bg-[#EAE4DC]/60 transition-colors cursor-pointer"
        >
          {t.tryAnotherNumber}
        </button>
      </div>
    );
  }

  return (
    <form
      // The app's own checks answer in the customer's language; the browser's
      // required bubble answered in English in the middle of an Arabic page.
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void handleSubmit();
      }}
      className="space-y-4"
    >
      {referralToken && (
        <p className="rounded-[12px] bg-[#1F7A4D]/8 border border-[#1F7A4D]/25 px-3.5 py-2 text-[13px] font-semibold text-[#1F7A4D]">
          {lang === "ar"
            ? "تمت دعوتك عن طريق صاحبك — سجّل عشان ياخد هديته!"
            : "Invited by a friend — join to send them a bonus!"}
        </p>
      )}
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
          ref={nameRef}
          id="join-name"
          type="text"
          autoComplete="name"
          required
          value={name}
          aria-invalid={fieldErrors.name ? true : undefined}
          aria-describedby={fieldErrors.name ? "join-name-error" : undefined}
          onChange={(e) => {
            setName(e.target.value);
            if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
          }}
          className={`w-full h-[52px] px-4 rounded-[16px] border bg-[#FBF8F4] text-[16px] text-[#1C1917] focus:outline-2 focus:outline-[#A8532A] ${
            fieldErrors.name ? "border-[#C0362C]" : "border-[#EAE4DC]"
          }`}
          placeholder={t.namePlaceholder}
        />
        {fieldErrors.name && (
          <p id="join-name-error" className="mt-1.5 text-[13px] text-[#C0362C] font-medium" role="alert">
            {fieldErrors.name}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="join-phone"
          className="block text-[14px] font-medium text-[#1C1917] mb-1.5"
        >
          {t.phoneLabel}
        </label>
        <input
          ref={phoneRef}
          id="join-phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          required
          dir="ltr"
          value={phone}
          aria-invalid={fieldErrors.phone ? true : undefined}
          aria-describedby={fieldErrors.phone ? "join-phone-error" : undefined}
          onChange={(e) => {
            setPhone(e.target.value);
            if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: undefined }));
          }}
          // The digits stay left-to-right, but the number starts under its own
          // label: on the right in Arabic, on the left in English.
          className={`w-full h-[52px] px-4 rounded-[16px] border bg-[#FBF8F4] text-[16px] text-[#1C1917] tabular-nums focus:outline-2 focus:outline-[#A8532A] ${
            fieldErrors.phone ? "border-[#C0362C]" : "border-[#EAE4DC]"
          } ${lang === "ar" ? "text-right" : "text-left"}`}
          placeholder="01012345678"
        />
        {fieldErrors.phone && (
          <p id="join-phone-error" className="mt-1.5 text-[13px] text-[#C0362C] font-medium" role="alert">
            {fieldErrors.phone}
          </p>
        )}
      </div>

      {birthdayEnabled && (
        <div>
          <span className="block text-[13.5px] font-medium text-[#1C1917] mb-1.5">
            {lang === "ar"
              ? "عيد ميلادك (اختياري — لتنبيه يوم ميلادك على المحفظة 🎂)"
              : "Birthday (optional — for a birthday Wallet alert 🎂)"}
          </span>
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label={lang === "ar" ? "يوم الميلاد" : "Birth day"}
              value={birthDay}
              onChange={(e) => setBirthDay(e.target.value)}
              className="h-[48px] px-3 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14.5px] text-[#1C1917]"
            >
              <option value="">{lang === "ar" ? "اليوم" : "Day"}</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={String(d)}>
                  {d}
                </option>
              ))}
            </select>
            <select
              aria-label={lang === "ar" ? "شهر الميلاد" : "Birth month"}
              value={birthMonth}
              onChange={(e) => setBirthMonth(e.target.value)}
              className="h-[48px] px-3 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14.5px] text-[#1C1917]"
            >
              <option value="">{lang === "ar" ? "الشهر" : "Month"}</option>
              {(lang === "ar"
                ? [
                    "يناير",
                    "فبراير",
                    "مارس",
                    "أبريل",
                    "مايو",
                    "يونيو",
                    "يوليو",
                    "أغسطس",
                    "سبتمبر",
                    "أكتوبر",
                    "نوفمبر",
                    "ديسمبر",
                  ]
                : [
                    "Jan",
                    "Feb",
                    "Mar",
                    "Apr",
                    "May",
                    "Jun",
                    "Jul",
                    "Aug",
                    "Sep",
                    "Oct",
                    "Nov",
                    "Dec",
                  ]
              ).map((label, idx) => (
                <option key={label} value={String(idx + 1)}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {fieldErrors.form && (
        <p className="text-[14px] text-[#C0362C] font-medium" role="alert">
          {fieldErrors.form}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full h-[56px] rounded-[16px] text-[17px] font-semibold transition-opacity duration-150 ease-out disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer"
        style={{ backgroundColor: brandColor, color: onBrand }}
      >
        {loading ? t.loading : walletEnabled ? t.submitWallet : t.submitBrowser}
      </button>

      <p className="text-[12.5px] leading-snug text-[#57534E] text-center">
        <BidiText text={t.walletHint} lang={lang} />
      </p>

      <p className="text-[12px] leading-relaxed text-[#57534E] text-center">
        {t.consent}{" "}
        <a href="/privacy" className="inline-flex items-center min-h-[44px] px-1 underline underline-offset-2 text-[#1C1917]">
          {lang === "ar" ? "الخصوصية" : "Privacy"}
        </a>
        {" · "}
        <a href="/terms" className="inline-flex items-center min-h-[44px] px-1 underline underline-offset-2 text-[#1C1917]">
          {lang === "ar" ? "الشروط" : "Terms"}
        </a>
      </p>

    </form>
  );
}
