"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage, type Language } from "@/lib/i18n";

interface JoinFormProps {
  slug: string;
  brandColor: string;
  walletEnabled: boolean;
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
  },
};

export function JoinForm({ slug, brandColor, walletEnabled }: JoinFormProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successCardPath, setSuccessCardPath] = useState<string | null>(null);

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
        body: JSON.stringify({ slug, name: name.trim(), phone: phone.trim() }),
      });
      const data = (await res.json()) as {
        cardPath?: string;
        saveUrl?: string | null;
        error?: string;
      };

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
          className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] text-[16px] text-[#1C1917] text-right tabular-nums focus:outline-2 focus:outline-[#A8532A]"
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
