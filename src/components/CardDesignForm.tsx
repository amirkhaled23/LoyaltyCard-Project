"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n";
import { copy } from "@/lib/shop-copy";
import { BrandColorPicker } from "@/components/BrandColorPicker";
import { CardPreview } from "@/components/CardPreview";
import { logoRadius, parseLogoShape, type LogoShape } from "@/lib/logo-shape";
import {
  DEFAULT_REWARD_ICON,
  REWARD_ICONS,
  RewardIcon,
  isRewardIcon,
} from "@/lib/reward-icons";

/** Any stored value as a trimmed string, never undefined and never a throw. */
function text(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

/** Everything this form owns, in the shape the save sends and onboarding keeps. */
export interface CardDesign {
  name: string;
  brandColor: string;
  logoUrl: string;
  logoShape: LogoShape;
  rewardTarget: number;
  rewardLabel: string;
  mode: "stamps" | "points";
  egpPerPoint: string;
  pointsTarget: string;
  stampShape: string;
  tiers: { at: string; label: string }[];
}

/** The card columns this form reads, from a shop row or from nothing at all. */
export interface CardDesignShop {
  id?: string | null;
  name?: string | null;
  brand_color?: string | null;
  logo_url?: string | null;
  logo_shape?: string | null;
  reward_target?: number | null;
  reward_label?: string | null;
  loyalty_mode?: string | null;
  egp_per_point?: number | null;
  points_target?: number | null;
  stamp_shape?: string | null;
  reward_tiers?: unknown;
}

/**
 * The customer card and everything on it: logo and its outline, brand colour,
 * the reward name, how members earn, the ladder, and the live preview.
 *
 * One component for the two places the card is set up. The dashboard renders it
 * in edit mode, where it saves itself; onboarding renders it in create mode,
 * where it reports every change up and the page's own submit creates the shop.
 * The fields, their order and the preview are therefore identical by
 * construction, not by being kept in step by hand.
 */
export function CardDesignForm({
  variant = "edit",
  shop = {},
  previewQrSvg,
  onChange,
  nameOverride,
  hideName = false,
}: {
  variant?: "create" | "edit";
  shop?: CardDesignShop;
  previewQrSvg?: string | null;
  /** Create mode: every edit lands here, so the page can create the shop. */
  onChange?: (values: CardDesign) => void;
  /**
   * Create mode can own the shop name itself - onboarding asks for it at the
   * top of the page, next to the link and the PIN - so the field moves out of
   * the card and the card reads the value it is given.
   */
  nameOverride?: string;
  hideName?: boolean;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang] ?? copy.en;
  const editing = variant === "edit";

  const [ownName, setOwnName] = useState(text(shop.name));
  // What the card shows and saves: the page's name when it owns one.
  const name = nameOverride !== undefined ? nameOverride : ownName;
  const setName = setOwnName;
  const [brandColor, setBrandColor] = useState(text(shop.brand_color) || "#A8532A");
  const [logoUrl, setLogoUrl] = useState(text(shop.logo_url));
  const [rewardTarget, setRewardTarget] = useState(
    Number.isFinite(Number(shop.reward_target)) && Number(shop.reward_target) >= 2
      ? Number(shop.reward_target)
      : 8
  );
  const [rewardLabel, setRewardLabel] = useState(text(shop.reward_label));
  // Two shapes only. A shop that was ever stored as "both" opens on stamps, and
  // keeps serving whichever card each member already joined.
  const [mode, setMode] = useState<"stamps" | "points">(() =>
    text(shop.loyalty_mode).trim().toLowerCase() === "points" ? "points" : "stamps"
  );
  // What the shop is stored as right now, so a switch can be recognised.
  const savedMode: "stamps" | "points" =
    text(shop.loyalty_mode).trim().toLowerCase() === "points" ? "points" : "stamps";
  // The switch, once the owner has seen how many members it moves.
  const [modeConfirm, setModeConfirm] = useState<{
    to: "stamps" | "points";
    affected: number;
    sample: { from: number; to: number }[];
  } | null>(null);
  const [egpPerPoint, setEgpPerPoint] = useState(
    shop.egp_per_point === null || shop.egp_per_point === undefined
      ? "10"
      : String(shop.egp_per_point)
  );
  const [pointsTarget, setPointsTarget] = useState(
    shop.points_target === null || shop.points_target === undefined
      ? "500"
      : String(shop.points_target)
  );
  // One shape for the whole shop, chosen once and used everywhere a stamp
  // circle is drawn.
  const [stampShape, setStampShape] = useState(() =>
    isRewardIcon(shop.stamp_shape) ? String(shop.stamp_shape) : DEFAULT_REWARD_ICON
  );
  const [shapeOpen, setShapeOpen] = useState(false);
  // The outline the owner picked for the logo, at the crop step. It travels
  // with the logo to every surface.
  const [logoShape, setLogoShape] = useState<LogoShape>(() =>
    parseLogoShape(shop.logo_shape)
  );
  const [tiers, setTiers] = useState<{ at: string; label: string }[]>(() => {
    // Whatever is stored - objects, [stamps, label] pairs, strings, nulls -
    // becomes three editable rows. A shape we cannot read becomes an empty row.
    const raw: unknown = shop.reward_tiers;
    const list = Array.isArray(raw) ? raw : [];
    const rows: { at: string; label: string }[] = [];
    for (const item of list) {
      if (rows.length >= 3) break;
      if (Array.isArray(item)) {
        const at = Number(item[0]);
        const label = text(item[1]);
        if (Number.isFinite(at) && at > 0 && label) {
          rows.push({ at: String(at), label });
        }
        continue;
      }
      if (item && typeof item === "object") {
        const record = item as { at?: unknown; label?: unknown; stamps?: unknown; reward?: unknown };
        const at = Number(record.at ?? record.stamps);
        const label = text(record.label ?? record.reward);
        if (Number.isFinite(at) && at > 0 && label) {
          rows.push({ at: String(at), label });
        }
      }
    }
    while (rows.length < 3) rows.push({ at: "", label: "" });
    return rows;
  });
  const [migrationPending, setMigrationPending] = useState(false);
  const [missingColumns, setMissingColumns] = useState<string[]>([]);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // The logo is cropped to a square before it is saved, so every surface - the
  // card, the join page, the staff screen, the printed QR - shows the same
  // square instead of each one guessing how to fit a rectangle.
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const [cropBusy, setCropBusy] = useState(false);
  const cropImgRef = useRef<HTMLImageElement | null>(null);
  const cropDragRef = useRef<{ x: number; y: number } | null>(null);
  const CROP_SIZE = 260;

  /** Displayed size and top-left of the image inside the crop square. */
  function cropGeometry() {
    const img = cropImgRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) return null;
    // Same fit the frame draws with, or the save and the frame disagree.
    const base = CROP_SIZE / Math.max(img.naturalWidth, img.naturalHeight);
    const scale = base * cropZoom;
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    return { scale, w, h, left: (CROP_SIZE - w) / 2 + cropOffset.x, top: (CROP_SIZE - h) / 2 + cropOffset.y };
  }

  async function uploadLogoBlob(blob: Blob, filename: string) {
    const fd = new FormData();
    fd.append("file", new File([blob], filename, { type: blob.type }));
    const res = await fetch("/api/owner/logo", { method: "POST", body: fd });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) throw new Error(data.error || "upload_failed");
    return data.url;
  }

  async function saveCroppedLogo() {
    const img = cropImgRef.current;
    const geo = cropGeometry();
    if (!img || !geo) return;
    setCropBusy(true);
    setLogoError(null);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no_canvas");
      // The frame's top-left corner, in the image's own pixels. Using the
      // centre here shifted every saved logo by half a frame, which is why the
      // saved square was mostly empty and the card showed a sliver.
      const sx = (0 - geo.left) / geo.scale;
      const sy = (0 - geo.top) / geo.scale;
      const side = CROP_SIZE / geo.scale;
      ctx.imageSmoothingQuality = "high";
      // The frame fits the whole logo and leaves padding around it: paint that
      // padding, or the saved square would be transparent where the logo ends.
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, 512, 512);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, 512, 512);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) throw new Error("no_blob");
      const url = await uploadLogoBlob(blob, "logo-square.png");
      setLogoUrl(url);
      setCropSrc(null);
    } catch {
      setLogoError(t.saveError);
    } finally {
      setCropBusy(false);
    }
  }

  function closeCrop() {
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    setCropSrc(null);
    setCropZoom(1);
    setCropOffset({ x: 0, y: 0 });
  }

  async function handleLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    // A vector has no pixels to crop: it goes straight up. Everything else is
    // cropped to a square first.
    if (file.type !== "image/svg+xml") {
      setCropZoom(1);
      setCropOffset({ x: 0, y: 0 });
      setCropSrc(URL.createObjectURL(file));
      return;
    }
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/owner/logo", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setLogoError(data.error || t.saveError);
        return;
      }
      setLogoUrl(data.url);
    } catch {
      setLogoError(t.saveError);
    } finally {
      setUploadingLogo(false);
    }
  }

  function updateTier(index: number, patch: Partial<{ at: string; label: string }>) {
    setTiers((prev) =>
      prev.map((tier, i) => (i === index ? { ...tier, ...patch } : tier))
    );
  }

  // Create mode: the page owns the submit, so every edit is reported up. The
  // callback lives in a ref so a new closure from the parent does not re-fire.
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  useEffect(() => {
    if (editing) return;
    onChangeRef.current?.({
      name,
      brandColor,
      logoUrl,
      logoShape,
      rewardTarget,
      rewardLabel,
      mode,
      egpPerPoint,
      pointsTarget,
      stampShape,
      tiers,
    });
  }, [
    editing,
    name,
    brandColor,
    logoUrl,
    logoShape,
    rewardTarget,
    rewardLabel,
    mode,
    egpPerPoint,
    pointsTarget,
    stampShape,
    tiers,
  ]);

  // What this form would save right now, as one string. Compared with the
  // snapshot taken at the last save (or at load), it decides whether the page
  // has unsaved changes, which is the whole point of the bar at the bottom.
  const formSnapshot = () =>
    JSON.stringify({
      name,
      brandColor,
      logoUrl,
      rewardTarget,
      rewardLabel,
      tiers,
      mode,
      egpPerPoint,
      pointsTarget,
      stampShape,
      logoShape,
    });
  const [savedSnapshot, setSavedSnapshot] = useState<string>("");

  useEffect(() => {
    setSavedSnapshot(formSnapshot());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = savedSnapshot !== "" && formSnapshot() !== savedSnapshot;

  // Only the dashboard's own form can have unsaved changes worth guarding. In
  // create mode there is nothing to come back to: the button creates the shop
  // and leaves the page, and a guard there holds the browser on the page with
  // "Leave site?" while the shop has already been created.
  useEffect(() => {
    if (!editing || !dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [editing, dirty]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !shop.id) return;
    setMsg(null);
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setMsg({ ok: false, text: t.errName });
      return;
    }
    // The one field with no check of its own: emptying it used to come back as
    // a generic "check your data" with nothing said about this field.
    if (rewardLabel.trim().length < 2) {
      setMsg({ ok: false, text: t.errRewardLabel });
      return;
    }

    // The card type belongs to the shop, so a switch moves every member and the
    // ladder with them. It happens inside this one save: the owner is shown the
    // numbers after it lands, not asked to confirm a second time, because a
    // second step left the form looking saved while nothing had been written.
    const switchingMode = mode !== savedMode;
    let switchPreview: { affected: number; sample: { from: number; to: number }[] } | null =
      null;
    if (switchingMode) {
      try {
        const res = await fetch(
          `/api/owner/mode-preview?shop=${encodeURIComponent(shop.id)}&mode=${mode}`
        );
        const data = (await res.json().catch(() => ({}))) as {
          affected?: number;
          sample?: { from: number; to: number }[];
        };
        if (res.ok) {
          switchPreview = {
            affected: Number(data.affected ?? 0),
            sample: Array.isArray(data.sample) ? data.sample : [],
          };
        }
      } catch {
        // The numbers are a courtesy; the save below still converts.
      }
    }

    // A row with a count and no text is still the owner's intent: keep it and
    // let the card show the reward name on that rung.
    const cleanTiers = tiers
      .map((tier) => ({ at: Number(tier.at), label: tier.label.trim() }))
      .filter((tier) => Number.isFinite(tier.at) && tier.at > 0)
      .sort((a, b) => a.at - b.at);

    setSaving(true);
    try {
      const res = await fetch("/api/owner/shop", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: shop.id,
          name: cleanName,
          brand_color: brandColor,
          logo_url: logoUrl.trim(),
          reward_target: rewardTarget,
          reward_label: rewardLabel.trim(),
          reward_tiers: cleanTiers,
          stamp_shape: isRewardIcon(stampShape) ? stampShape : DEFAULT_REWARD_ICON,
          logo_shape: logoShape,
          loyalty_mode: mode,
          egp_per_point: egpPerPoint.trim() === "" ? 10 : Number(egpPerPoint),
          points_target: pointsTarget.trim() === "" ? 500 : Number(pointsTarget),
        }),
      });
      const data = (await res.json()) as {
        code?: string;
        error?: string;
        migration_pending?: boolean;
        missing_columns?: string[];
      };
      if (!res.ok) {
        setMsg({
          ok: false,
          text: res.status === 401 ? t.sessionExpired : data.error || t.saveError,
        });
        return;
      }
      setSavedSnapshot(formSnapshot());
      setMigrationPending(Boolean(data.migration_pending));
      setMissingColumns(Array.isArray(data.missing_columns) ? data.missing_columns : []);
      setMsg({
        ok: true,
        text: switchPreview
          ? `${t.saved} ${t.modeSwitchDone(switchPreview.affected)}`
          : t.saved,
      });
      router.refresh();
    } catch {
      setMsg({ ok: false, text: t.saveError });
    } finally {
      setSaving(false);
    }
  }

  const fields = (
    <>
      {modeConfirm && (
          <div className="rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] p-4 space-y-2">
            <p className="text-[14px] font-semibold text-[#1C1917]">
              {t.modeSwitchTitle}
            </p>
            <p className="text-[13px] leading-relaxed text-[#57534E]">
              {t.modeSwitchHint(
                modeConfirm.affected,
                modeConfirm.to === "points"
                  ? lang === "ar"
                    ? "النقاط"
                    : "points"
                  : lang === "ar"
                    ? "الأختام"
                    : "stamps"
              )}
            </p>
            {modeConfirm.sample.length > 0 && (
              <p className="text-[12.5px] text-[#57534E]">
                {modeConfirm.sample
                  .map((row) =>
                    t.modeSwitchSample(
                      row.from,
                      row.to,
                      modeConfirm.to === "points"
                        ? lang === "ar"
                          ? "نقطة"
                          : "points"
                        : lang === "ar"
                          ? "ختم"
                          : "stamps"
                    )
                  )
                  .join(" · ")}
              </p>
            )}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModeConfirm(null)}
                className="h-10 px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold text-[#57534E]"
              >
                {t.modeSwitchCancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setModeConfirm(null);
                  void handleSave({
                    preventDefault() {},
                  } as React.FormEvent);
                }}
                className="h-10 px-3 rounded-[10px] bg-[#A8532A] text-white text-[13px] font-semibold"
              >
                {t.modeSwitchConfirm}
              </button>
            </div>
          </div>
      )}
      {migrationPending && (
        <p className="text-[12px] font-medium text-amber-700" role="status">
          {t.migrationPending}{" "}
          <code className="font-mono text-[11px]" dir="ltr">
            {missingColumns.filter((c) => c !== "unknown").join(", ") || "—"}
          </code>
        </p>
      )}
        {/* Logo upload + live preview */}
        <div className="space-y-2.5 pt-1">
          <label className="block text-[14px] font-medium">{t.logoSection}</label>
          <div className="flex items-center gap-4">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={name}
                className="w-16 h-16 object-cover border border-[#EAE4DC] shrink-0"
                style={{ borderRadius: logoRadius(logoShape, 64) }}
              />
            ) : (
              <div
                className="w-16 h-16 flex items-center justify-center text-white font-display font-bold text-[22px] shrink-0"
                style={{
                  backgroundColor: brandColor || "#A8532A",
                  borderRadius: logoRadius(logoShape, 64),
                }}
              >
                {name.trim().slice(0, 1) || "S"}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="inline-flex items-center justify-center h-9 px-4 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-semibold text-[#1C1917] hover:border-[#A8532A]/40 cursor-pointer">
                {uploadingLogo ? t.uploading : t.uploadLogo}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => void handleLogoFile(e)}
                  disabled={uploadingLogo}
                  className="sr-only"
                />
              </label>
              <p className="text-[12px] text-[#57534E]">{t.logoHint}</p>
            </div>
          </div>
          {logoError && (
            <p className="text-[12px] text-[#C0362C] font-medium" role="alert">
              {logoError}
            </p>
          )}
          <input
            type="url"
            dir="ltr"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder={t.logoUrlLabel}
            className="w-full h-[44px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px]"
          />
        </div>

        {!hideName && (
          <div>
            <label className="block text-[14px] font-medium mb-1">
              {t.shopName}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4]"
            />
          </div>
        )}

        <BrandColorPicker
          value={brandColor}
          onChange={setBrandColor}
          label={t.brandColor}
        />

        {/* A stamp card is counted in stamps, so this is the stamps target. On a
            points shop the points target below is the one that counts, and a
            second "stamps" field next to it only confuses. */}
        {mode === "stamps" && (
          <div>
            <label className="block text-[14px] font-medium mb-1">
              {t.rewardTarget}
            </label>
            <input
              type="number"
              min={2}
              max={20}
              value={rewardTarget}
              onChange={(e) => setRewardTarget(Number(e.target.value))}
              className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
            />
          </div>
        )}

        <div>
          <label className="block text-[14px] font-medium mb-1">
            {t.rewardLabel}
          </label>
          <input
            type="text"
            value={rewardLabel}
            onChange={(e) => setRewardLabel(e.target.value)}
            className="w-full h-[50px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4]"
          />
          <p className="mt-1 text-[12px] text-[#57534E]">{t.rewardLabelHint}</p>
        </div>

        <div className="pt-1 space-y-2">
          <label className="block text-[14px] font-medium">
            {t.loyaltySection}
          </label>
          <p className="text-[12px] text-[#57534E]">{t.loyaltyHint}</p>
          <div className="flex flex-wrap gap-2">
            {(["stamps", "points"] as const).map((option) => {
              const active = mode === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMode(option)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-4 rounded-[12px] border text-[14px] font-semibold ${
                    active
                      ? "text-white"
                      : "bg-white text-[#1C1917] border-[#EAE4DC]"
                  }`}
                  style={
                    active
                      ? { backgroundColor: brandColor, borderColor: brandColor }
                      : undefined
                  }
                >
                  {option === "stamps" ? t.modeStamps : t.modePoints}
                </button>
              );
            })}
          </div>
          {/* A stamp card has circles to draw in; a points card has none, so the
              control only exists in stamps mode. */}
          {mode === "stamps" && (
          <div className="pt-2 space-y-1.5">
            <label className="block text-[13px] font-medium text-[#57534E]">
              {t.stampShape}
            </label>
            <button
              type="button"
              onClick={() => setShapeOpen((open) => !open)}
              aria-expanded={shapeOpen}
              aria-label={t.stampShape}
              className="w-full h-[44px] px-3.5 rounded-[12px] border bg-[#FBF8F4] flex items-center justify-between gap-2"
              style={{ borderColor: shapeOpen ? brandColor : "#EAE4DC" }}
            >
              <span className="flex items-center gap-2 min-w-0">
                <RewardIcon id={stampShape} size={18} color={brandColor} />
                <span className="text-[14px] text-[#1C1917] truncate">
                  {(() => {
                    const icon = REWARD_ICONS.find((item) => item.id === stampShape);
                    if (!icon) return t.stampShape;
                    return lang === "ar" ? icon.labelAr : icon.label;
                  })()}
                </span>
              </span>
              <span className="text-[11px] text-[#A8A29E]" aria-hidden="true">
                {shapeOpen ? "▲" : "▼"}
              </span>
            </button>
            {shapeOpen && (
              <div className="mt-2 grid grid-cols-7 gap-1.5 rounded-[12px] border border-[#EAE4DC] bg-white p-2">
                {REWARD_ICONS.map((icon) => {
                  const active = stampShape === icon.id;
                  return (
                    <button
                      key={icon.id}
                      type="button"
                      title={lang === "ar" ? icon.labelAr : icon.label}
                      aria-label={lang === "ar" ? icon.labelAr : icon.label}
                      aria-pressed={active}
                      onClick={() => {
                        setStampShape(icon.id);
                        setShapeOpen(false);
                      }}
                      className="h-9 rounded-[8px] border flex items-center justify-center"
                      style={{
                        borderColor: active ? brandColor : "#EAE4DC",
                        backgroundColor: active ? "#FBF8F4" : "#FFFFFF",
                      }}
                    >
                      <RewardIcon
                        id={icon.id}
                        size={16}
                        color={active ? brandColor : "#57534E"}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          )}
          {mode !== "stamps" && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[13px] font-medium mb-1">
                  {t.egpPerPoint}
                </label>
                <input
                  type="number"
                  min={1}
                  step="1"
                  dir="ltr"
                  value={egpPerPoint}
                  onChange={(e) => setEgpPerPoint(e.target.value)}
                  className="w-full h-[46px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
                />
                <p className="mt-1 text-[12px] text-[#57534E]">
                  {t.egpPerPointHint}
                </p>
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">
                  {t.pointsTarget}
                </label>
                <input
                  type="number"
                  min={10}
                  step="10"
                  dir="ltr"
                  value={pointsTarget}
                  onChange={(e) => setPointsTarget(e.target.value)}
                  className="w-full h-[46px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums"
                />
                <p className="mt-1 text-[12px] text-[#57534E]">
                  {t.pointsTargetHint}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="pt-1 space-y-2">
          <label className="block text-[14px] font-medium">
            {t.ladderSection}
          </label>
          <p className="text-[12px] text-[#57534E]">{t.ladderHint}</p>
          <div className="space-y-2">
            {tiers.map((tier, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={999}
                  dir="ltr"
                  value={tier.at}
                  onChange={(e) => updateTier(i, { at: e.target.value })}
                  placeholder={mode === "points" ? t.tierPoints : t.tierAt}
                  aria-label={`${mode === "points" ? t.tierPoints : t.tierAt} ${i + 1}`}
                  className="w-[92px] h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] tabular-nums text-[14px]"
                />
                <input
                  type="text"
                  value={tier.label}
                  onChange={(e) => updateTier(i, { label: e.target.value })}
                  placeholder={t.tierLabel}
                  aria-label={`${t.tierLabel} ${i + 1}`}
                  className="flex-1 min-w-0 h-[44px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
                />
              </div>
            ))}
          </div>
        </div>
      {msg && (
          <p
            className={`text-[13px] font-medium ${
              msg.ok ? "text-emerald-700" : "text-[#C0362C]"
            }`}
            role="alert"
          >
            {msg.text}
          </p>
      )}
      {editing && (
        <button
          type="submit"
          disabled={saving || uploadingLogo}
          className="w-full h-[52px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[16px] font-semibold transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? t.saving : t.savePrograms}
        </button>
      )}
    </>
  );

  const preview = (
        <CardPreview
          qrSvg={previewQrSvg}
          shopName={name}
          logoUrl={logoUrl || null}
          logoShape={logoShape}
          brandColor={brandColor}
          rewardTarget={
            mode === "points" ? Number(pointsTarget) || 500 : rewardTarget
          }
          rewardLabel={rewardLabel}
          rewardTiers={tiers
            .map((tier) => ({ at: Number(tier.at), label: tier.label.trim() }))
            .filter((tier) => Number.isFinite(tier.at) && tier.at > 0)}
          stampShape={stampShape}
          program={mode}
          points={undefined}
        />
  );

  return (
    <div className="space-y-6 pb-24">
      {cropSrc && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-[420px] bg-white rounded-t-[22px] sm:rounded-[22px] p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-[17px] font-bold text-[#1C1917]">
                {lang === "ar" ? "ظبط اللوجو" : "Frame your logo"}
              </h3>
              <p className="text-[12.5px] text-[#57534E]">
                {lang === "ar"
                  ? "اسحب الصورة وظبط التكبير. المربع ده هو اللي هيتحفظ وهيبان في كل حتة."
                  : "Drag to position and zoom. This square is what gets saved and shown everywhere."}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div
                className="relative overflow-hidden rounded-[14px] bg-white border border-[#EAE4DC] touch-none select-none shrink-0"
                style={{ width: CROP_SIZE, height: CROP_SIZE }}
                onPointerDown={(e) => {
                  cropDragRef.current = { x: e.clientX - cropOffset.x, y: e.clientY - cropOffset.y };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  const drag = cropDragRef.current;
                  if (!drag) return;
                  setCropOffset({ x: e.clientX - drag.x, y: e.clientY - drag.y });
                }}
                onPointerUp={() => {
                  cropDragRef.current = null;
                }}
                onPointerCancel={() => {
                  cropDragRef.current = null;
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={cropImgRef}
                  src={cropSrc}
                  alt=""
                  draggable={false}
                  onLoad={() => setCropOffset({ x: 0, y: 0 })}
                  style={(() => {
                    const img = cropImgRef.current;
                    if (!img || !img.naturalWidth) return { width: CROP_SIZE, height: CROP_SIZE, objectFit: "cover" as const };
                    const base = CROP_SIZE / Math.max(img.naturalWidth, img.naturalHeight);
                    const scale = base * cropZoom;
                    const w = img.naturalWidth * scale;
                    const h = img.naturalHeight * scale;
                    return {
                      position: "absolute" as const,
                      width: w,
                      height: h,
                      left: (CROP_SIZE - w) / 2 + cropOffset.x,
                      top: (CROP_SIZE - h) / 2 + cropOffset.y,
                      maxWidth: "none",
                    };
                  })()}
                />
              </div>

              {/* How it will look at the top of the card. */}
              <div className="flex-1 space-y-2">
                <div className="rounded-[14px] p-2.5 flex items-center gap-2" style={{ backgroundColor: brandColor }}>
                  <div
                    className="relative w-9 h-9 overflow-hidden bg-white/20 shrink-0"
                    style={{ borderRadius: logoRadius(logoShape, 36) }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cropSrc}
                      alt=""
                      style={(() => {
                        const img = cropImgRef.current;
                        if (!img || !img.naturalWidth) return { width: 36, height: 36, objectFit: "cover" as const };
                        const base = 36 / Math.max(img.naturalWidth, img.naturalHeight);
                        const scale = base * cropZoom;
                        const w = img.naturalWidth * scale;
                        const h = img.naturalHeight * scale;
                        return {
                          position: "absolute" as const,
                          width: w,
                          height: h,
                          left: (36 - w) / 2 + cropOffset.x * (36 / CROP_SIZE),
                          top: (36 - h) / 2 + cropOffset.y * (36 / CROP_SIZE),
                          maxWidth: "none",
                        };
                      })()}
                    />
                  </div>
                  <span className="text-[12px] font-semibold text-white truncate">
                    {name || (lang === "ar" ? "اسم المحل" : "Shop name")}
                  </span>
                </div>
                <p className="text-[11.5px] text-[#57534E]">
                  {lang === "ar" ? "شكلها على الكارت" : "On the card"}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#57534E]">
                {lang === "ar" ? "شكل اللوجو" : "Logo shape"}
              </label>
              <div className="flex gap-2">
                {(["square", "rounded", "circle"] as const).map((option) => {
                  const active = logoShape === option;
                  const label =
                    option === "square"
                      ? lang === "ar" ? "مربع" : "Square"
                      : option === "rounded"
                      ? lang === "ar" ? "مربع بحواف" : "Rounded"
                      : lang === "ar" ? "دايرة" : "Circle";
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setLogoShape(option)}
                      aria-pressed={active}
                      className={`flex-1 h-9 rounded-[10px] border text-[12.5px] font-semibold ${
                        active
                          ? "text-white"
                          : "bg-white text-[#1C1917] border-[#EAE4DC]"
                      }`}
                      style={
                        active
                          ? { backgroundColor: brandColor, borderColor: brandColor }
                          : undefined
                      }
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[12px] font-medium text-[#57534E]">
                {lang === "ar" ? "تكبير" : "Zoom"}
              </label>
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={cropZoom}
                onChange={(e) => setCropZoom(Number(e.target.value))}
                className="w-full accent-[#A8532A]"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={closeCrop}
                className="flex-1 h-11 rounded-[12px] border border-[#EAE4DC] bg-white text-[14px] font-semibold text-[#57534E]"
              >
                {lang === "ar" ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={cropBusy}
                onClick={() => void saveCroppedLogo()}
                className="flex-1 h-11 rounded-[12px] text-white text-[14px] font-semibold disabled:opacity-60"
                style={{ backgroundColor: brandColor }}
              >
                {cropBusy
                  ? lang === "ar" ? "بنحفظ…" : "Saving…"
                  : lang === "ar" ? "استخدم الصورة" : "Use this"}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] items-start [&>*]:min-w-0">
        {editing ? (
          <form
            id="card-design-form"
            onSubmit={handleSave}
            noValidate
            className="min-w-0 bg-white rounded-[22px] p-6 border border-[#EAE4DC] space-y-4 overflow-hidden"
          >
            <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
              {t.programsHeading}
            </h2>
            {fields}
          </form>
        ) : (
          <div className="min-w-0 bg-white rounded-[22px] p-6 border border-[#EAE4DC] space-y-4 overflow-hidden">
            <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
              {t.programsHeading}
            </h2>
            {fields}
          </div>
        )}

        <div className="min-w-0 w-full lg:w-[340px] lg:sticky lg:top-6">
          {preview}
        </div>
      </div>

      {editing && dirty && (
        <div className="fixed inset-x-0 bottom-0 z-40 bg-white border-t border-[#EAE4DC] shadow-[0_-6px_20px_rgba(28,25,23,0.08)]">
          <div className="max-w-[980px] mx-auto px-4 py-3 flex items-center gap-3">
            <p className="flex-1 min-w-0 text-[13px] font-medium text-[#1C1917]">
              {lang === "ar" ? "فيه تغييرات لسه ما اتحفظتش" : "You have unsaved changes"}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-10 px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold text-[#57534E]"
            >
              {lang === "ar" ? "إلغاء" : "Discard"}
            </button>
            <button
              type="submit"
              form="card-design-form"
              className="h-10 px-4 rounded-[10px] text-white text-[13px] font-semibold"
              style={{ backgroundColor: brandColor }}
            >
              {saving
                ? lang === "ar" ? "بنحفظ…" : "Saving…"
                : lang === "ar" ? "احفظ" : "Save"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
