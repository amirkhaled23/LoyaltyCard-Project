"use client";

import { textOnBrand } from "@/lib/color";
import { pt, GOOGLE_GEOMETRY as G, googleCardText, stripDeep } from "@/lib/wallet-card";
import { CardScaler } from "@/components/CardScaler";

export interface GooglePassPreviewProps {
  shopName: string;
  logoUrl: string | null;
  stripUrl: string | null;
  memberName: string;
  rewardLabel: string;
  count: number;
  target: number;
  mode: "stamps" | "points";
  bg: string;
  qrSvg: string | null;
}

/**
 * The Google Wallet loyalty card, drawn the way Google draws it.
 *
 * This is not the Apple card recoloured: Google lays this pass out from named
 * fields, and the shape is Google's, not ours. Two consequences are visible
 * here and worth knowing:
 *  - Google crops the programme logo into a circle, so a wide wordmark loses its
 *    ends. Anything inside the outer 15% is eaten.
 *  - Google picks the text colour from the background. Our text and label
 *    colours are Apple-only; the best this preview can do is what Google does.
 */
export function GooglePassPreview({
  shopName,
  logoUrl,
  stripUrl,
  memberName,
  rewardLabel,
  count,
  target,
  mode,
  bg,
  qrSvg,
}: GooglePassPreviewProps) {
  const text = googleCardText({ mode, count, target, rewardLabel, memberName });
  // Google decides this itself; it contrasts against the card colour.
  const fg = textOnBrand(bg);
  const labelStyle = {
    // 9pt: Google's small field labels. (member.labelPt is the row's position.)
    fontSize: pt(9),
    letterSpacing: pt(0.9),
    fontWeight: 600,
    color: fg,
    opacity: 0.72,
    textTransform: "uppercase" as const,
    lineHeight: 1,
  };

  return (
    <CardScaler widthPt={G.widthPt} heightPt={G.heightPt}>
    <div
      dir="ltr"
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: bg,
        color: fg,
        borderRadius: pt(G.radiusPt),
        overflow: "hidden",
        boxShadow: "0 18px 40px -26px rgba(28,25,23,0.55)",
      }}
    >
      {/* circular programme logo, issuer and programme name */}
      <div
        style={{
          position: "absolute",
          left: pt(G.paddingPt),
          top: pt(G.header.topPt),
          width: pt(G.header.logoPt),
          height: pt(G.header.logoPt),
          borderRadius: "50%",
          overflow: "hidden",
          backgroundColor: "#FFFFFF",
        }}
      >
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt=""
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: stripDeep(bg),
              color: fg,
              fontSize: pt(18),
              fontWeight: 700,
            }}
          >
            {(shopName || "?").trim().charAt(0).toUpperCase()}
          </div>
        )}
      </div>

      <div
        style={{
          position: "absolute",
          left: pt(G.paddingPt + G.header.logoPt + G.header.gapPt),
          top: pt(G.header.topPt),
          width: pt(375 - G.paddingPt * 2 - G.header.logoPt - G.header.gapPt),
        }}
      >
        <div style={{ ...labelStyle, fontSize: pt(G.header.issuerPt) }}>
          <span dir="auto">{shopName}</span>
        </div>
        <div
          dir="auto"
          style={{
            fontSize: pt(G.header.programPt),
            fontWeight: 600,
            marginTop: pt(3),
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {shopName}
        </div>
      </div>

      {/* hero band, full width */}
      <div
        style={{
          position: "absolute",
          top: pt(G.hero.topPt),
          left: 0,
          right: 0,
          height: pt(G.hero.heightPt),
          overflow: "hidden",
        }}
      >
        {stripUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={stripUrl}
            alt=""
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              background: `linear-gradient(180deg, ${bg} 0%, ${stripDeep(bg)} 100%)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: `0 ${pt(24)}`,
              boxSizing: "border-box",
            }}
          >
            <span
              dir="auto"
              style={{
                fontSize: pt(24),
                fontWeight: 700,
                color: fg,
                textAlign: "center",
                lineHeight: 1.15,
              }}
            >
              {shopName}
            </span>
          </div>
        )}
      </div>

      {/* the holder */}
      <div style={{ position: "absolute", left: pt(G.paddingPt), top: pt(G.member.labelPt) }}>
        <div style={labelStyle}>{text.memberLabel}</div>
        <div
          dir="auto"
          style={{ fontSize: pt(15), fontWeight: 600, marginTop: pt(3) }}
        >
          {text.memberValue}
        </div>
      </div>

      {/* the counter */}
      <div style={{ position: "absolute", left: pt(G.paddingPt), top: pt(G.points.labelPt) }}>
        <div style={labelStyle}>{text.pointsLabel}</div>
        <div
          style={{
            fontSize: pt(G.points.sizePt),
            fontWeight: 700,
            lineHeight: 1.05,
            marginTop: pt(2),
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {text.balance}
        </div>
      </div>

      {/* the text rows */}
      <div style={{ position: "absolute", left: pt(G.paddingPt), top: pt(G.reward.labelPt) }}>
        <div style={labelStyle}>{text.rewardLabel}</div>
        <div dir="auto" style={{ fontSize: pt(14), fontWeight: 600, marginTop: pt(3) }}>
          {text.rewardValue}
        </div>
      </div>

      <div style={{ position: "absolute", left: pt(G.paddingPt), top: pt(G.progress.labelPt) }}>
        <div style={labelStyle}>{text.progressLabel}</div>
        <div
          dir="auto"
          style={{
            fontSize: pt(14),
            fontWeight: 600,
            marginTop: pt(3),
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {text.progressValue}
        </div>
      </div>

      {/* barcode, on its own light strip */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: pt(G.barcode.heightPt),
          backgroundColor: "#FFFFFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {qrSvg ? (
          <div
            style={{ width: pt(G.barcode.sizePt), height: pt(G.barcode.sizePt), lineHeight: 0 }}
            dangerouslySetInnerHTML={{
              __html: qrSvg.replace(
                "<svg ",
                '<svg style="width:100%;height:100%;display:block" '
              ),
            }}
          />
        ) : null}
      </div>
    </div>
    </CardScaler>
  );
}
