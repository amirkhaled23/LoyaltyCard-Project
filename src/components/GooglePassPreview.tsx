"use client";

import { textOnBrand } from "@/lib/color";
import { cropStyle, FULL_STRIP, type StripCrop, pt, GOOGLE_GEOMETRY as G, googleCardText, stripDeep } from "@/lib/wallet-card";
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
  /** The part of the picture the hero shows: the whole cover by default. */
  stripCrop?: StripCrop;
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
  stripCrop = FULL_STRIP,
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

  // A Google pass with no picture is shorter: without a hero there is nothing
  // to fill the extra height, and a tall empty block of colour is what made the
  // card read as a coloured rectangle instead of a pass.
  const cardHeight = stripUrl ? G.heightPt : 236;

  // On the white body the labels are grey on white, not white on the colour.
  const bodyLabel = {
    fontSize: pt(9),
    letterSpacing: pt(0.9),
    fontWeight: 600,
    color: fg,
    opacity: 0.7,
    textTransform: "uppercase" as const,
    lineHeight: 1,
  };

  return (
    <CardScaler widthPt={G.widthPt} heightPt={cardHeight}>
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
          // Google's own card treatment: a tighter corner and no drop shadow.
          borderRadius: pt(12),
          overflow: "hidden",
        }}
      >
        {/* Card title: the logo, the issuer, the holder, and the balance. These
            four are the fields Google's card-title section draws, in its order. */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: pt(10),
            padding: `${pt(14)} ${pt(G.paddingPt)} ${pt(10)}`,
            flexShrink: 0,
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

        {/* The card's own colour runs under the fields and the code: Google
            draws the code on the card, and a white slab behind it was a block
            of white that a real pass does not have. */}
        <div
          style={{
            backgroundColor: "transparent",
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minHeight: 0,
          }}
        >
          {/* The code sits high on Google's card, above the data rows, not at
              the bottom: their template draws the barcode straight under the
              card title and puts the fields below it. */}
          <div
            style={{
              // Google draws the code on the card itself, not on a white slab.
              backgroundColor: "transparent",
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
              style={{
                width: pt(113),
                height: pt(113),
                padding: pt(12),
                boxSizing: "border-box",
                backgroundColor: "#FFFFFF",
                borderRadius: pt(14),
                lineHeight: 0,
              }}
              dangerouslySetInnerHTML={{
                __html: qrSvg.replace(
                  "<svg ",
                  '<svg style="width:100%;height:100%;display:block" '
                ),
              }}
            />
          ) : null}
          </div>

          {/* One row, the reward, at full width: the holder's name is already in
              the title band, so a MEMBER row only said it twice. */}
          <div
            style={{
              padding: `${pt(10)} ${pt(G.paddingPt)} ${pt(10)}`,
              flexShrink: 0,
            }}
          >
            <div style={bodyLabel}>{text.rewardLabel}</div>
            <div
              dir="auto"
              style={{
                fontSize: pt(13),
                fontWeight: 600,
                lineHeight: 1.3,
                marginTop: pt(3),
                color: fg,
              }}
            >
              {text.rewardValue}
            </div>
          </div>

        {/* Google's bottom section: the picture as a block that closes the
            card, after the fields, not a thin band above the code. */}
        {stripUrl ? (
          <div
            style={{
              position: "relative",
              width: "100%",
              flex: 1,
              minHeight: pt(150),
              backgroundColor: bg,
              overflow: "hidden",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={stripUrl}
              alt=""
              style={{ width: "100%", height: "100%", display: "block", ...cropStyle(stripCrop) }}
            />
          </div>
        ) : null}

        </div>
      </div>
    </CardScaler>
  );
}
