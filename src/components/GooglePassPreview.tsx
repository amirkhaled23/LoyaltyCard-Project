"use client";

import { textOnBrand } from "@/lib/color";
import { useEffect, useRef, useState } from "react";
import {
  cropBandStyle,
  FULL_STRIP,
  type StripCrop,
  pt,
  GOOGLE_GEOMETRY as G,
  GOOGLE_HERO_ASPECT,
  STRIP_ASPECT,
  googleCardText,
} from "@/lib/wallet-card";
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
  /** Resolved background fill inside the circular logo safe zone. */
  logoCircleBg?: string;
  /** Which language the field labels are written in. */
  lang?: "en" | "ar";
  /** Eagerly load the hero image for above-the-fold previews. */
  priority?: boolean;
  /** Optional rendered width hint so SSR/first paint matches without flash. */
  initialWidthPx?: number;
}

/**
 * The Google Wallet loyalty card preview, laid out 1:1 to match the real
 * Android Google Wallet pass: horizontal logo + issuer header, subtle divider,
 * program title, single two-column row (inline balance + stacked reward),
 * centered QR white card with alternate code, and the 1032 × 336 hero band
 * flush at the bottom.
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
  logoCircleBg,
  lang = "en",
  priority = false,
  initialWidthPx,
}: GooglePassPreviewProps) {
  const text = googleCardText({
    mode,
    count,
    target,
    rewardLabel,
    memberName,
    lang,
  });
  const fg = textOnBrand(bg);
  const dividerColor =
    fg === "#FFFFFF" ? "rgba(255,255,255,0.22)" : "rgba(28,25,23,0.16)";
  const [aspect, setAspect] = useState(0);
  const bandRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const el = bandRef.current;
    if (el && el.complete && el.naturalWidth && el.naturalHeight) {
      const next = el.naturalWidth / el.naturalHeight;
      setAspect(Math.abs(next - STRIP_ASPECT) >= 0.02 ? next : 0);
    } else {
      setAspect(0);
    }
  }, [stripUrl]);

  return (
    <CardScaler widthPt={G.widthPt} heightPt={G.heightPt} initialWidthPx={initialWidthPx}>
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
        {/* Top horizontal header bar: circular logo + issuer name */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: pt(G.header.gapPt),
            padding: `${pt(G.header.topPt)} ${pt(G.paddingPt)}`,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: pt(G.header.logoPt),
              height: pt(G.header.logoPt),
              borderRadius: "50%",
              border: "1.5px solid rgba(255,255,255,0.8)",
              overflow: "hidden",
              backgroundColor: logoCircleBg || bg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt=""
                style={{ width: "70%", height: "70%", objectFit: "contain" }}
              />
            ) : (
              <span style={{ fontSize: pt(14), fontWeight: 700, color: fg }}>
                {shopName.trim().charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div
            dir="auto"
            style={{
              fontSize: pt(G.header.issuerPt),
              fontWeight: 600,
              lineHeight: 1.2,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              minWidth: 0,
            }}
          >
            {shopName}
          </div>
        </div>

        {/* Hairline divider */}
        <div
          style={{
            height: pt(1),
            width: "100%",
            backgroundColor: dividerColor,
            flexShrink: 0,
          }}
        />

        {/* Program title */}
        <div
          dir="auto"
          style={{
            padding: `${pt(14)} ${pt(G.paddingPt)} 0`,
            textAlign: "start",
            fontSize: pt(G.header.programPt),
            fontWeight: 700,
            lineHeight: 1.15,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            flexShrink: 0,
          }}
        >
          {lang === "ar" ? "كارت الولاء" : "Loyalty Card"}
        </div>

        {/* Single two-column row matching Android Google Wallet */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: pt(16),
            padding: `${pt(14)} ${pt(G.paddingPt)} 0`,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              minWidth: 0,
              fontSize: pt(G.points.sizePt),
              fontWeight: 700,
              lineHeight: 1.25,
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "nowrap",
            }}
          >
            {text.pointsLabel}{" "}
            <span
              dir="ltr"
              style={{
                display: "inline-block",
                direction: "ltr",
                unicodeBidi: "isolate",
              }}
            >
              {`${count} / ${target}`}
            </span>
          </div>
          <div style={{ minWidth: 0, textAlign: "end", flex: 1 }}>
            <div
              style={{
                fontSize: pt(11),
                fontWeight: 600,
                opacity: 0.88,
                textTransform: "uppercase",
                lineHeight: 1.2,
              }}
            >
              {text.rewardLabel}
            </div>
            <div
              dir="auto"
              style={{
                marginTop: pt(2),
                fontSize: pt(15),
                fontWeight: 700,
                lineHeight: 1.25,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {rewardLabel}
            </div>
          </div>
        </div>

        {/* Centered QR white tile + alternate code */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: `${pt(10)} 0`,
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                width: pt(G.barcode.sizePt),
                height: pt(G.barcode.sizePt),
                padding: pt(12),
                boxSizing: "border-box",
                backgroundColor: "#FFFFFF",
                borderRadius: pt(14),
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
                  marginTop: pt(8),
                  fontSize: pt(14),
                  fontWeight: 700,
                  letterSpacing: pt(0.6),
                  fontVariantNumeric: "tabular-nums",
                  lineHeight: 1.2,
                }}
              >
                {code}
              </div>
            ) : null}
          </div>
        </div>

        {/* Bottom full-bleed 1032 x 336 Google hero banner */}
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
              loading={priority ? "eager" : "lazy"}
              decoding={priority ? "sync" : "async"}
              fetchPriority={priority ? "high" : "auto"}
              onLoad={(e) => {
                const el = e.currentTarget;
                if (el.naturalWidth && el.naturalHeight) {
                  const next = el.naturalWidth / el.naturalHeight;
                  if (Math.abs(next - STRIP_ASPECT) >= 0.02) {
                    setAspect(next);
                  }
                }
              }}
              style={cropBandStyle(stripCrop, aspect, GOOGLE_HERO_ASPECT)}
            />
          </div>
        ) : null}
      </div>
    </CardScaler>
  );
}
