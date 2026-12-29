"use client";

import { textOnBrand } from "@/lib/color";
import { useEffect, useRef, useState } from "react";
import { cropBandStyle, FULL_STRIP, type StripCrop, pt, GOOGLE_GEOMETRY as G, googleCardText } from "@/lib/wallet-card";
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
  /** Optional human-readable code printed beneath the QR (Google alternateText). */
  code?: string;
  /** Which language the field labels are written in. */
  lang?: "en" | "ar";
}

/**
 * The Google Wallet loyalty card, laid out the way Google draws one.
 *
 * The structure and the proportions come from Google's own loyalty example
 * (developers.google.com/static/wallet/images/passes/templates/
 * card_customization_predefined.png, 412 x 916) and from a real card made by
 * another issuer, both of which agree: the shop colour fills the card, a small
 * round logo sits centred at the top with the issuer under it and the title
 * under that, then two field pairs in a two-column row, then the code in its
 * own small white panel, and the picture closes the card as a thin band.
 *
 * The band is the point of the layout: on the reference it takes about the
 * bottom sixth of the card, so the photo never dominates the card the way it
 * does on Apple's store card.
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
  code,
  lang = "en",
}: GooglePassPreviewProps) {
  const text = googleCardText({ mode, count, target, rewardLabel, memberName, lang });
  const fg = textOnBrand(bg);
  // The picture's own shape decides how far the band must zoom to show only
  // the window the owner framed, so it is read from the element itself.
  const [aspect, setAspect] = useState(0);
  const bandRef = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const el = bandRef.current;
    if (el && el.complete && el.naturalWidth && el.naturalHeight) {
      setAspect(el.naturalWidth / el.naturalHeight);
    } else {
      setAspect(0);
    }
  }, [stripUrl]);

  const label = {
    fontSize: pt(9),
    letterSpacing: pt(0.9),
    fontWeight: 600,
    color: fg,
    opacity: 0.86,
    textTransform: "uppercase" as const,
    lineHeight: 1,
  };
  const value = {
    fontSize: pt(14),
    fontWeight: 600,
    lineHeight: 1.25,
    color: fg,
  } as const;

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
        }}
      >
        {/* Card title: the round logo, the issuer, then the title. Google draws
            all three centred and fixes their position. */}
        <div style={{ paddingTop: pt(18), textAlign: "center", flexShrink: 0 }}>
          <div
            style={{
              width: pt(40),
              height: pt(40),
              margin: "0 auto",
              borderRadius: "50%",
              overflow: "hidden",
              backgroundColor: "rgba(255,255,255,0.9)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <span style={{ fontSize: pt(18), fontWeight: 700, color: bg }}>
                {shopName.trim().charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div dir="auto" style={{ fontSize: pt(11), opacity: 0.88, marginTop: pt(8) }}>
            {shopName}
          </div>
          <div
            dir="auto"
            style={{
              fontSize: pt(20),
              fontWeight: 700,
              lineHeight: 1.15,
              marginTop: pt(2),
              padding: `0 ${pt(20)}`,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {lang === "ar" ? "كارت الولاء" : "Loyalty Card"}
          </div>
        </div>

        {/* Two field pairs, label above value, in two columns: the balance and
            what it buys. This is the row Google's example puts under the title. */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: pt(16),
            padding: `${pt(14)} ${pt(16)} 0`,
            flexShrink: 0,
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={label}>{text.pointsLabel}</div>
            <div style={{ ...value, fontVariantNumeric: "tabular-nums" }}>
              {count} / {target}
            </div>
          </div>
          <div style={{ minWidth: 0, flex: 1, textAlign: "end" }}>
            <div style={label}>{text.rewardLabel}</div>
            <div
              dir="auto"
              style={{ ...value, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
            >
              {rewardLabel}
            </div>
          </div>
        </div>

        {/* The code in its own small white panel, centred, with the number under
            it: the only white on the card. */}
        <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                width: pt(G.barcode.sizePt),
                height: pt(G.barcode.sizePt),
                padding: pt(10),
                boxSizing: "border-box",
                backgroundColor: "#FFFFFF",
                borderRadius: pt(10),
                margin: "0 auto",
                lineHeight: 0,
              }}
            >
              {qrSvg ? (
                <div
                  style={{ width: "100%", height: "100%", lineHeight: 0 }}
                  dangerouslySetInnerHTML={{
                    __html: qrSvg.replace(
                      "<svg ",
                      '<svg style="width:100%;height:100%;display:block" '
                    ),
                  }}
                />
              ) : null}
            </div>
            {code ? (
              <div
                dir="ltr"
                style={{
                  marginTop: pt(5),
                  fontSize: pt(9.5),
                  fontWeight: 600,
                  letterSpacing: pt(1.1),
                  opacity: 0.9,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {code}
              </div>
            ) : null}
          </div>
        </div>

        {/* The picture closes the card as a thin full-bleed band at the bottom. */}
        {stripUrl ? (
          <div
            style={{
              position: "relative",
              width: "100%",
              height: pt(G.hero.heightPt),
              marginTop: "auto",
              flexShrink: 0,
              overflow: "hidden",
              backgroundColor: bg,
              lineHeight: 0,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={bandRef}
              src={stripUrl}
              alt=""
              onLoad={(e) => {
                const el = e.currentTarget;
                if (el.naturalWidth && el.naturalHeight) setAspect(el.naturalWidth / el.naturalHeight);
              }}
              style={cropBandStyle(stripCrop, aspect, G.widthPt / G.hero.heightPt)}
            />
          </div>
        ) : null}
      </div>
    </CardScaler>
  );
}
