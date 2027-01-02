"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { CardDesignForm, type CardDesign } from "@/components/CardDesignForm";
import { revealField } from "@/lib/reveal";

const copy = {
  en: {
    title: "Set up your shop in 1 minute",
    lead: "One page: your shop, then the card your customers will see.",
    stepAccount: "Account",
    stepShop: "Your shop",
    stepPayment: "Payment",
    shopSection: "Your shop",
    shopName: "Shop name",
    shopNamePlaceholder: "e.g. Nakhla Cafe",
    yourLink: "Your link",
    shopSlugHint: "Made from the shop name. Change it if you like.",
    staffPin: "Staff PIN",
    staffPinHint: "The code your staff type to open the staff screen.",
    submit: "Create my shop",
    loading: "Creating your shop...",
    errName: "Shop name must be at least 2 characters",
    errSlug: "Shop link must be 3–40 lowercase letters, numbers, or dashes",
    errPin: "Staff PIN must be at least 4 characters",
    errGeneric: "Something went wrong, please check your details",
    errNetwork: "Network error, please try again",
    missingField: (field: string) => `Missing: ${field}. The field is above.`,
  },
  ar: {
    title: "محلك في دقيقة",
    lead: "صفحة واحدة: محلك، وبعدها الكارت اللي العميل هيشوفه.",
    stepAccount: "الحساب",
    stepShop: "محلك",
    stepPayment: "الدفع",
    shopSection: "محلك",
    shopName: "اسم المحل",
    shopNamePlaceholder: "مثال: كافيه النخلة",
    yourLink: "لينك المحل",
    shopSlugHint: "بيتكوّن من اسم المحل. غيّره لو عايز.",
    staffPin: "كود الموظف",
    staffPinHint: "الكود اللي الموظف بيكتبه علشان يفتح شاشة الموظف.",
    submit: "افتح المحل",
    loading: "بنجهز محلك...",
    errName: "اسم المحل لازم يكون حرفين على الأقل",
    errSlug: "لينك المحل لازم يكون من 3 إلى 40 حرف إنجليزي صغير أو رقم أو شرطة",
    errPin: "كود الموظف لازم يكون 4 أرقام على الأقل",
    errGeneric: "حصلت مشكلة، تأكد من البيانات",
    errNetwork: "النت فيه مشكلة، جرّب تاني",
    missingField: (field: string) => `ناقص: ${field}. الحقل فوق.`,
  },
} as const;

/** The shop link, made from the name: lowercase, dashes, nothing else. */
function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

/** A link for a name with no Latin letters in it, so a shop can still be made. */
function fallbackSlug(): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  let out = "shop-";
  for (let i = 0; i < 4; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export default function OnboardingPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];

  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [slug, setSlug] = useState("");
  // Once he edits the link himself, the name stops overwriting it.
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [staffPin, setStaffPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The card form owns everything about the card; the page keeps the last
  // values it reported and saves them with the shop it creates.
  const [card, setCard] = useState<CardDesign | null>(null);
  // A plan picked on /pricing and carried through sign-in, so the page that
  // asks for money opens on the plan the owner already chose.
  const [plan, setPlan] = useState<"monthly" | "yearly" | null>(null);
  // Where the submit stopped, so the page can go there instead of leaving the
  // person at the button wondering what happened.
  const [missing, setMissing] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const slugRef = useRef<HTMLInputElement>(null);
  const pinRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("plan");
    if (raw === "monthly" || raw === "yearly") setPlan(raw);

    let cancelled = false;
    const applyBrand = (rawBrand: string | null | undefined) => {
      const clean = rawBrand?.trim();
      if (!clean || cancelled) return;
      setName((prev) => {
        if (prev.trim()) return prev;
        setSlug((s) => (s.trim() ? s : slugify(clean)));
        return clean;
      });
    };

    try {
      const stored = sessionStorage.getItem("seal_signup_brand");
      if (stored) {
        applyBrand(stored);
        sessionStorage.removeItem("seal_signup_brand");
        return;
      }
    } catch {
      // ignore storage errors
    }

    void import("@/lib/supabase/client")
      .then(({ createClient }) => createClient().auth.getUser())
      .then(({ data }) => {
        const metaBrand = (data?.user?.user_metadata as { brand_name?: unknown } | undefined)
          ?.brand_name;
        if (typeof metaBrand === "string") {
          applyBrand(metaBrand);
        }
      })
      .catch(() => {
        // ignore prefill errors
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNameError(null);
    setSlugError(null);
    setPinError(null);
    setMissing(null);

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setNameError(t.errName);
      setMissing(t.shopName);
      revealField(nameRef.current);
      return;
    }
    if (staffPin.trim().length < 4) {
      setPinError(t.errPin);
      setMissing(t.staffPin);
      revealField(pinRef.current);
      return;
    }
    const cleanSlug = slugify(slug) || slugify(cleanName) || fallbackSlug();
    if (!/^[a-z0-9-]{3,40}$/.test(cleanSlug)) {
      setSlugError(t.errSlug);
      setMissing(t.yourLink);
      revealField(slugRef.current);
      return;
    }
    if (cleanSlug !== slug) setSlug(cleanSlug);

    setLoading(true);
    try {
      const create = (candidate: string) =>
        fetch("/api/owner/shop", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: cleanName,
            slug: candidate,
            brand_color: card?.brandColor || "#A8532A",
            logo_url: card?.logoUrl?.trim() || "",
            reward_target: card?.rewardTarget ?? 8,
            reward_label: card?.rewardLabel?.trim() || "Free coffee",
            staff_pin: staffPin.trim(),
          }),
        });

      // A link made from the shop name is a guess, so a taken one is the page's
      // problem, not his: try cafe, cafe-2, cafe-3 ... and show the one that
      // worked. A link he typed himself is his choice, so its error stands.
      let res = await create(cleanSlug);
      let data = (await res.json()) as {
        error?: string;
        shop?: { id?: string; slug?: string };
      };
      if (!slugTouched && res.status === 409) {
        const base = cleanSlug.slice(0, 35);
        for (let n = 2; n <= 8; n += 1) {
          const candidate = `${base}-${n}`;
          res = await create(candidate);
          data = (await res.json()) as {
            error?: string;
            shop?: { id?: string; slug?: string };
          };
          if (res.ok && data.shop?.slug) {
            setSlug(candidate);
            break;
          }
          if (res.status !== 409) break;
        }
      }
      if (!res.ok || !data.shop?.slug) {
        if (!slugTouched && res.status === 409) setSlugError(data.error || t.errSlug);
        else setError(data.error || t.errGeneric);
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

      // Paid plans go straight to checkout; Free Trial goes directly to the
      // dashboard with no card step in the way.
      router.push(plan ? `/pay?plan=${plan}` : "/app");
      router.refresh();
    } catch {
      setError(t.errNetwork);
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh p-5 bg-[#FBF8F4]">
      <div className="mx-auto w-full max-w-[980px] py-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-[22px] font-semibold text-[#1C1917]">
              {t.title}
            </h1>
            <p className="mt-1 text-[13px] text-[#57534E]">{t.lead}</p>
          </div>
          <LanguageToggle />
        </div>

        <nav
          aria-label={lang === "ar" ? "خطوات الإعداد" : "Setup steps"}
          className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#EAE4DC] bg-white px-3.5 py-2 text-[12px] font-semibold"
        >
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 inline-flex items-center justify-center text-[11px]" aria-hidden="true">✓</span>
            {t.stepAccount}
          </span>
          <span className="text-[#EAE4DC]" aria-hidden="true">→</span>
          <span className="inline-flex items-center gap-1.5 text-[#A8532A]">
            <span className="w-5 h-5 rounded-full bg-[#A8532A] text-white inline-flex items-center justify-center text-[11px] tabular-nums">2</span>
            {t.stepShop}
          </span>
          {plan && (
            <>
              <span className="text-[#EAE4DC]" aria-hidden="true">→</span>
              <span className="inline-flex items-center gap-1.5 text-[#57534E]">
                <span className="w-5 h-5 rounded-full bg-[#FBF8F4] border border-[#EAE4DC] text-[#57534E] inline-flex items-center justify-center text-[11px] tabular-nums">3</span>
                {t.stepPayment}
              </span>
            </>
          )}
        </nav>

        {/* One form, top to bottom: the shop, the card, then the one button. */}
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <section className="w-full bg-white rounded-[22px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,.06),0_8px_24px_rgba(28,25,23,.06)] space-y-4">
            <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
              {t.shopSection}
            </h2>

            <div>
              <label htmlFor="onboard-name" className="block text-[14px] font-medium mb-1">
                {t.shopName}
              </label>
              <input
                id="onboard-name"
                ref={nameRef}
                type="text"
                required
                value={name}
                onChange={(e) => {
                  const next = e.target.value;
                  setName(next);
                  if (nameError) setNameError(null);
                  if (missing) setMissing(null);
                  if (!slugTouched) setSlug(slugify(next));
                }}
                className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4]"
                placeholder={t.shopNamePlaceholder}
                aria-invalid={nameError ? true : undefined}
                aria-describedby={nameError ? "onboard-name-error" : undefined}
              />
              {nameError && (
                <p id="onboard-name-error" className="mt-1 text-[13px] font-medium text-[#C0362C]" role="alert">
                  {nameError}
                </p>
              )}

              {/* The link follows the name, and stays editable in one small line. */}
              <div className="mt-2 flex items-center gap-1.5 text-[13px]">
                <span className="text-[#57534E] shrink-0">{t.yourLink}:</span>
                <span className="text-[#57534E] shrink-0" dir="ltr">
                  /j/
                </span>
                <input
                  id="onboard-slug"
                  ref={slugRef}
                  type="text"
                  dir="ltr"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase());
                    if (slugError) setSlugError(null);
                    if (missing) setMissing(null);
                  }}
                  className="min-w-0 flex-1 h-11 px-3 rounded-[10px] border border-[#EAE4DC] bg-white font-mono text-[13px] text-[#1C1917]"
                  placeholder="nakhla-cafe"
                  aria-label={t.yourLink}
                  aria-invalid={slugError ? true : undefined}
                  aria-describedby={slugError ? "onboard-slug-error" : "onboard-slug-hint"}
                />
              </div>
              <p id="onboard-slug-hint" className="mt-1 text-[12px] text-[#57534E]">{t.shopSlugHint}</p>
              {slugError && (
                <p id="onboard-slug-error" className="mt-1 text-[13px] font-medium text-[#C0362C]" role="alert">
                  {slugError}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="onboard-pin" className="block text-[14px] font-medium mb-1">
                {t.staffPin}
              </label>
              <input
                id="onboard-pin"
                ref={pinRef}
                type="tel"
                inputMode="numeric"
                required
                dir="ltr"
                value={staffPin}
                onChange={(e) => {
                  setStaffPin(e.target.value);
                  if (pinError) setPinError(null);
                  if (missing) setMissing(null);
                }}
                className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
                placeholder="1234"
                aria-invalid={pinError ? true : undefined}
                aria-describedby={pinError ? "onboard-pin-error" : "onboard-pin-hint"}
              />
              {pinError ? (
                <p id="onboard-pin-error" className="mt-1 text-[13px] font-medium text-[#C0362C]" role="alert">
                  {pinError}
                </p>
              ) : (
                <p id="onboard-pin-hint" className="mt-1 text-[12px] text-[#57534E]">{t.staffPinHint}</p>
              )}
            </div>
          </section>

          {/* The same card form the dashboard uses, in create mode: it reports
              every change up and the button below saves it all with the shop. */}
          <CardDesignForm
            variant="create"
            onChange={setCard}
            nameOverride={name}
            hideName
          />

          {error && (
            <p className="text-[14px] text-[#C0362C] font-medium" role="alert">
              {error}
            </p>
          )}

          {/* By the button, for anyone the scroll did not move: what is missing,
              in the same words as the field label above. */}
          {missing && (
            <p
              className="text-[14px] font-medium text-[#C0362C] rounded-[12px] bg-red-50 border border-red-200 px-3.5 py-2.5"
              role="alert"
            >
              {t.missingField(missing)}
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
      </div>
    </main>
  );
}
