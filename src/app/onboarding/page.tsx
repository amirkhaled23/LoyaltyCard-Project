"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { CardDesignForm, type CardDesign } from "@/components/CardDesignForm";

const copy = {
  en: {
    title: "Set up your shop in 1 minute",
    lead: "Pick your card below. This is exactly what your customers will see.",
    createSection: "Your shop",
    shopName: "Shop name",
    shopNamePlaceholder: "e.g. Nakhla Cafe",
    shopSlug: "Shop link (slug)",
    shopSlugHint: "Lowercase letters, numbers, and dashes only (3–40 chars).",
    staffPin: "Staff PIN",
    staffPinHint: "The code your staff type to open the staff screen.",
    submit: "Create my shop",
    loading: "Creating...",
    errName: "Shop name must be at least 2 characters",
    errSlug: "Shop code must be 3–40 lowercase letters, numbers, or dashes",
    errPin: "Staff PIN must be at least 4 characters",
    errGeneric: "Something went wrong, please check your details",
    errNetwork: "Network error, please try again",
  },
  ar: {
    title: "محلك في دقيقة",
    lead: "ظبط الكارت تحت. ده بالظبط اللي هيشوفه العميل.",
    createSection: "محلك",
    shopName: "اسم المحل",
    shopNamePlaceholder: "مثال: كافيه النخلة",
    shopSlug: "لينك المحل",
    shopSlugHint: "حروف إنجليزية صغيرة وأرقام وشرطة بس (3 إلى 40 حرف).",
    staffPin: "كود الموظف",
    staffPinHint: "الكود اللي الموظف بيكتبه علشان يفتح شاشة الموظف.",
    submit: "افتح المحل",
    loading: "لحظة...",
    errName: "اسم المحل لازم يكون حرفين على الأقل",
    errSlug: "لينك المحل لازم يكون من 3 إلى 40 حرف إنجليزي صغير أو رقم أو شرطة",
    errPin: "كود الموظف لازم يكون 4 أرقام على الأقل",
    errGeneric: "حصلت مشكلة، تأكد من البيانات",
    errNetwork: "النت فيه مشكلة، جرّب تاني",
  },
} as const;

export default function OnboardingPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];

  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [slug, setSlug] = useState("");
  const [staffPin, setStaffPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The card form owns everything about the card, including the shop name. The
  // page keeps the last values it reported and sends them when the shop is
  // created, so there is one card form and no second copy of it here.
  const [card, setCard] = useState<CardDesign | null>(null);
  // A plan picked on /pricing and carried through sign-in, so the page that
  // asks for money opens on the plan the owner already chose.
  const [plan, setPlan] = useState<"monthly" | "yearly" | null>(null);
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("plan");
    if (raw === "monthly" || raw === "yearly") setPlan(raw);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    // The shop code is typed by hand: fix what can be fixed instead of
    // refusing the whole save over one stray space or capital.
    const cleanSlug = slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    if (cleanSlug !== slug) setSlug(cleanSlug);

    setNameError(null);
    if (cleanName.length < 2) {
      setNameError(t.errName);
      return;
    }
    if (!/^[a-z0-9-]{3,40}$/.test(cleanSlug)) {
      setError(t.errSlug);
      return;
    }
    if (staffPin.trim().length < 4) {
      setError(t.errPin);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/owner/shop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          slug: cleanSlug,
          brand_color: card?.brandColor || "#A8532A",
          logo_url: card?.logoUrl?.trim() || "",
          reward_target: card?.rewardTarget ?? 8,
          reward_label: card?.rewardLabel?.trim() || "Free coffee",
          staff_pin: staffPin.trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        shop?: { id?: string; slug?: string };
      };
      if (!res.ok || !data.shop?.slug) {
        setError(data.error || t.errGeneric);
        setLoading(false);
        return;
      }

      // The rest of the card - how members earn, the ladder, the two shapes -
      // is not part of creating a shop, so it is saved right after with the
      // same save the card page uses. A column this database has not been given
      // yet drops out of that save instead of taking the shop down with it.
      if (data.shop.id && card) {
        const cleanTiers = card.tiers
          .map((tier) => ({ at: Number(tier.at), label: tier.label.trim() }))
          .filter((tier) => Number.isFinite(tier.at) && tier.at > 0)
          .sort((a, b) => a.at - b.at);
        await fetch("/api/owner/shop", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: data.shop.id,
            name: cleanName,
            brand_color: card.brandColor,
            logo_url: card.logoUrl.trim(),
            reward_target: card.rewardTarget,
            reward_label: card.rewardLabel.trim(),
            reward_tiers: cleanTiers,
            stamp_shape: card.stampShape,
            logo_shape: card.logoShape,
            loyalty_mode: card.mode,
            egp_per_point:
              card.egpPerPoint.trim() === "" ? 10 : Number(card.egpPerPoint),
            points_target:
              card.pointsTarget.trim() === "" ? 500 : Number(card.pointsTarget),
          }),
        }).catch(() => {
          // The shop exists either way; the card can be finished on its page.
        });
      }

      // A new owner is not a customer: the next step is paying for the plan
      // they picked, and the dashboard after that. The join page is a link to
      // share, not a place to land.
      router.push(plan ? `/pay?plan=${plan}` : "/pay");
      router.refresh();
    } catch {
      setError(t.errNetwork);
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh p-5 bg-[#FBF8F4]">
      <div className="mx-auto w-full max-w-[980px] py-6 space-y-6">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-[22px] font-semibold text-[#1C1917]">
            {t.title}
          </h1>
          <LanguageToggle />
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="w-full bg-white rounded-[22px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,.06),0_8px_24px_rgba(28,25,23,.06)] space-y-4"
        >
          <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
            {t.createSection}
          </h2>

          <div>
            <label className="block text-[14px] font-medium mb-1">
              {t.shopName}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError(null);
              }}
              className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4]"
              placeholder={t.shopNamePlaceholder}
              aria-invalid={nameError ? true : undefined}
            />
            {nameError && (
              <p className="mt-1 text-[13px] font-medium text-[#C0362C]" role="alert">
                {nameError}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[14px] font-medium mb-1">
              {t.shopSlug}
            </label>
            <input
              type="text"
              required
              dir="ltr"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] font-mono"
              placeholder="nakhla-cafe"
            />
            <p className="mt-1 text-[12px] text-[#57534E]">{t.shopSlugHint}</p>
          </div>

          <div>
            <label className="block text-[14px] font-medium mb-1">
              {t.staffPin}
            </label>
            <input
              type="tel"
              inputMode="numeric"
              required
              dir="ltr"
              value={staffPin}
              onChange={(e) => setStaffPin(e.target.value)}
              className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
              placeholder="1234"
            />
            <p className="mt-1 text-[12px] text-[#57534E]">{t.staffPinHint}</p>
          </div>

          {error && (
            <p className="text-[14px] text-[#C0362C] font-medium" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-[56px] rounded-[16px] bg-[#A8532A] hover:bg-[#934621] text-white text-[17px] font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? t.loading : t.submit}
          </button>
        </form>

        <CardDesignForm
          variant="create"
          onChange={setCard}
          nameOverride={name}
          hideName
        />
      </div>
    </main>
  );
}
