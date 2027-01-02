"use client";

import { useEffect, useRef, useState } from "react";
import { cropBandStyle, FULL_STRIP, STRIP_ASPECT, type StripCrop, pt, WALLET_GEOMETRY as G, walletCardText } from "@/lib/wallet-card";
import { CardScaler } from "@/components/CardScaler";

export interface WalletPassPreviewProps {
  shopName: string;
  logoUrl: string | null;
  stripUrl: string | null;
  rewardLabel: string;
  /** The sample holder's name, in the MEMBER field. */
  memberName?: string;
  count: number;
  target: number;
  mode: "stamps" | "points";
  bg: string;
  fg: string;
  labelColor: string;
  /** The part of the picture the card shows: the whole cover by default. */
  stripCrop?: StripCrop;
  /** The QR as an inline SVG string, drawn by the same encoder the pass uses. */
  qrSvg: string | null;
  /** What is printed under the QR: the member's card token. */
  code: string;
  /** Where the logo sits inside its tile: the uploaded file is usually a square. */
  logoFit?: "cover" | "contain";
  /** Which language the field labels are written in. */
  lang?: "en" | "ar";
  /** Eagerly load the strip image for above-the-fold previews. */
  priority?: boolean;
  /** Optional rendered width hint so SSR/first paint matches without flash. */
  initialWidthPx?: number;
}

/**
 * The Apple Wallet store card, drawn the way a real one is laid out.
 *
 * Header bar at the top (logo + shop name leading, counter trailing), one
 * full-bleed 375 × 144 pt strip image edge to edge directly underneath with no
 * inset and no rounding on the image itself (left empty when there is no photo),
 * one row of two fields with the label above the value, then the QR code in its
 * own white panel near the bottom edge.
 *
 * Every position comes from WALLET_GEOMETRY in points, so the card is the same
 * shape at 280 px on a phone and at 420 px beside the settings.
 */
export function WalletPassPreview({
  shopName,
  logoUrl,
  stripUrl,
  rewardLabel,
  memberName = "",
  count,
  target,
  mode,
  bg,
  fg,
  labelColor,
  stripCrop = FULL_STRIP,
  qrSvg,
  logoFit = "contain",
  lang = "en",
  priority = false,
  initialWidthPx,
}: WalletPassPreviewProps) {
  // The picture's shape decides how far the block zooms to show only the
  // window the owner framed; without it the block can only centre the picture.
  const [aspect, setAspect] = useState(0);
  const photoRef = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const el = photoRef.current;
    if (el && el.complete && el.naturalWidth && el.naturalHeight) {
      const next = el.naturalWidth / el.naturalHeight;
      if (Math.abs(next - STRIP_ASPECT) >= 0.02) {
        setAspect(next);
      } else {
        setAspect(0);
      }
    } else {
      setAspect(0);
    }
  }, [stripUrl]);
  const text = walletCardText({ mode, count, target, rewardLabel, lang });
  const labelStyle = {
    fontSize: pt(G.fields.labelSizePt),
    letterSpacing: pt(1.1),
    fontWeight: 600,
    color: labelColor,
    textTransform: "uppercase" as const,
    lineHeight: 1,
  };

  return (
    <CardScaler widthPt={G.widthPt} heightPt={G.heightPt} initialWidthPx={initialWidthPx}>
      <div
        dir={lang === "ar" ? "rtl" : "ltr"}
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
        {/* Full-width Apple storeCard header: logo/name leading, counter trailing. */}
        <div
          style={{
            position: "absolute",
            left: pt(G.paddingPt),
            right: pt(G.paddingPt),
            top: pt(G.header.topPt),
            height: pt(G.header.bandPt - G.header.topPt - 8),
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: pt(12),
            zIndex: 2,
          }}
        >
          <div
            style={{
              minWidth: 0,
              flex: 1,
              display: "flex",
              alignItems: "center",
              gap: pt(8),
            }}
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt=""
                style={{
                  width: pt(32),
                  height: pt(32),
                  objectFit: logoFit,
                  flexShrink: 0,
                  display: "block",
                }}
              />
            ) : null}
            <span
              dir="auto"
              style={{
                fontSize: pt(16),
                fontWeight: 700,
                lineHeight: 1.15,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                color: fg,
              }}
            >
              {shopName}
            </span>
          </div>
          <div style={{ flexShrink: 0, textAlign: "end" }}>
            <div style={labelStyle}>{text.counterLabel}</div>
            <div
              style={{
                fontSize: pt(G.header.countPt),
                fontWeight: 700,
                lineHeight: 1.05,
                marginTop: pt(2),
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <bdi dir="ltr">
                {text.count} <span style={{ opacity: 0.55 }}>/</span> {target}
              </bdi>
            </div>
          </div>
        </div>

        {/* Full-bleed Apple storeCard strip: edge to edge under the header, no
            inset and no rounding on the image itself. Empty when there is no photo. */}
        <div
          data-card-photo
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: pt(G.photo.topPt),
            width: "100%",
            height: pt(G.photo.heightPt),
            overflow: "hidden",
            borderRadius: 0,
            backgroundColor: bg,
          }}
        >
          {stripUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={photoRef}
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
              style={{
                ...cropBandStyle(stripCrop, aspect, G.photo.widthPt / G.photo.heightPt),
                borderRadius: 0,
              }}
            />
          ) : logoUrl ? (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: bg,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt={shopName}
                style={{
                  maxHeight: "62%",
                  maxWidth: "56%",
                  objectFit: "contain",
                  display: "block",
                }}
              />
            </div>
          ) : null}
        </div>

        {/* One row of two fields, label above value: who holds the card and what
            it buys. This is the row a real store card carries under the photo. */}
        <div
          style={{
            position: "absolute",
            left: pt(G.paddingPt),
            right: pt(G.paddingPt),
            top: pt(G.fields.labelPt),
            display: "flex",
            justifyContent: "space-between",
            gap: pt(16),
          }}
        >
          <div style={{ minWidth: 0, flex: 1, textAlign: "start" }}>
            <div style={labelStyle}>{lang === "ar" ? "العضو" : "MEMBER"}</div>
            <div
              style={{
                fontSize: pt(G.fields.valueSizePt),
                fontWeight: 500,
                marginTop: pt(4),
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                textAlign: "start",
              }}
            >
              {memberName}
            </div>
          </div>
          <div style={{ minWidth: 0, flex: 1, textAlign: "end" }}>
            <div style={labelStyle}>{text.rewardLabel}</div>
            <div
              style={{
                fontSize: pt(G.fields.valueSizePt),
                fontWeight: 500,
                marginTop: pt(4),
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                textAlign: "end",
              }}
            >
              {text.rewardValue}
            </div>
          </div>
        </div>

        {/* The code in its own white panel, square, centred, near the bottom:
            the panel measured 145 pt a side with 19 pt of card below it. */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            top: pt(G.qr.topPt),
            width: pt(G.qr.tilePt),
            height: pt(G.qr.tilePt),
            backgroundColor: "#FFFFFF",
            borderRadius: pt(G.qr.radiusPt),
            padding: pt((G.qr.tilePt - G.qr.sizePt) / 2),
            boxSizing: "border-box",
          }}
        >
          {qrSvg ? (
            <div
              style={{ width: "100%", height: "100%", lineHeight: 0 }}
              // The SVG comes from our own encoder (lib/qr-svg), never from a user.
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
