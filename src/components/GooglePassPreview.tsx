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
  /** Which language the field labels are written in. */
  lang?: "en" | "ar";
}

/**
 * The Google Wallet loyalty card, banded the way Google lays it out.
 *
 * This is not the Apple card recoloured: Google builds the pass from named
 * fields, and the order below is that field order - the programme and its
 * holder, the strip image, the balance with the nearest reward, and the code.
 * Each band carries one thing, so the eye always knows where it goes next.
 *
 * Everything here is a field the pass really has. There is no rewards ladder,
 * because our pass does not carry one.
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
  lang = "en",
}: GooglePassPreviewProps) {
  const text = googleCardText({ mode, count, target, rewardLabel, memberName, lang });
  // Google decides this itself; it contrasts against the card colour.
  const fg = textOnBrand(bg);
  const label = {
    fontSize: pt(9),
    letterSpacing: pt(0.9),
    fontWeight: 600,
    color: fg,
    opacity: 0.7,
    textTransform: "uppercase" as const,
    lineHeight: 1,
  };

  return (
    <CardScaler widthPt={G.widthPt} heightPt={G.heightPt}>
      <div
        dir={lang === "ar" ? "rtl" : "ltr"}
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: bg,
          color: fg,
          borderRadius: pt(G.radiusPt),
          overflow: "hidden",
          boxShadow: "0 18px 40px -26px rgba(28,25,23,0.55)",
        }}
      >
        {/* The bands above leave room for the code pinned at the bottom. */}
        <div style={{ paddingBottom: pt(G.barcode.heightPt), display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        {/* Band one: who the card is for, and the number that matters */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: pt(10),
            padding: `${pt(14)} ${pt(G.paddingPt)} ${pt(12)}`,
          }}
        >
          <div
            style={{
              width: pt(G.header.logoPt),
              height: pt(G.header.logoPt),
              borderRadius: "50%",
              overflow: "hidden",
              flexShrink: 0,
              backgroundColor: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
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
              <span style={{ fontSize: pt(18), fontWeight: 700, color: stripDeep(bg) }}>
                {shopName.trim().charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div dir="auto" style={{ fontSize: pt(16), fontWeight: 700, lineHeight: 1.2 }}>
              {shopName}
            </div>
            <div
              dir="auto"
              style={{ fontSize: pt(12), opacity: 0.85, marginTop: pt(2), lineHeight: 1.2 }}
            >
              {text.memberValue}
            </div>
          </div>

          <div style={{ textAlign: "end", flexShrink: 0 }}>
            <div style={label}>{text.pointsLabel}</div>
            <div
              style={{
                fontSize: pt(G.points.sizePt),
                fontWeight: 700,
                lineHeight: 1,
                marginTop: pt(4),
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {text.balance}
            </div>
          </div>
        </div>

        {/* Band two: the strip, the one picture on the card */}
        <div
          style={{
            width: "100%",
            height: pt(G.hero.heightPt),
            flexShrink: 0,
            backgroundColor: stripDeep(bg),
            position: "relative",
          }}
        >
          {stripUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={stripUrl}
              alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                background: `linear-gradient(180deg, ${bg} 0%, ${stripDeep(bg)} 100%)`,
              }}
            />
          )}
        </div>

        {/* Band three: what the number is worth */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: pt(8),
            padding: `${pt(12)} ${pt(G.paddingPt)}`,
            flex: 1,
          }}
        >
          <div style={label}>{text.rewardLabel}</div>
          <div
            dir="auto"
            style={{
              fontSize: pt(13),
              fontWeight: 600,
              lineHeight: 1.25,
              minWidth: 0,
            }}
          >
            {text.rewardValue}
          </div>
        </div>

        </div>

        {/* Band four: the code, on its own white panel. Pinned to the bottom of
            the card so it can never sit outside the rounded body, however tall
            the bands above it turn out to be. */}
        <div
          style={{
            position: "absolute",
            insetInline: 0,
            bottom: 0,
            backgroundColor: "#FFFFFF",
            height: pt(G.barcode.heightPt),
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: pt(4),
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
          <div
            style={{
              fontSize: pt(8),
              letterSpacing: pt(1.2),
              color: "#8A817A",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {text.balance}
          </div>
        </div>
      </div>
    </CardScaler>
  );
}
