"use client";

import { useEffect, useRef, useState } from "react";
import { cropBandStyle, FULL_STRIP, type StripCrop, pt, WALLET_GEOMETRY as G, walletCardText } from "@/lib/wallet-card";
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
}

/**
 * The Apple Wallet store card, drawn the way a real one is laid out.
 *
 * The layout is measured from a real store card at a known scale: header fields
 * at the top right, the shop's photo as a large centred block, one row of two
 * fields with the label above the value, then the code in its own white panel
 * near the bottom edge. There is no thin strip band and no logo-and-name line,
 * because a real card has neither.
 *
 * Every position comes from WALLET_GEOMETRY in points, so the card is the same
 * shape at 280 px on a phone and at 420 px beside the settings.
 */
export function WalletPassPreview({
  shopName,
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
  lang = "en",
}: WalletPassPreviewProps) {
  // The picture's shape decides how far the block zooms to show only the
  // window the owner framed; without it the block can only centre the picture.
  const [aspect, setAspect] = useState(0);
  const photoRef = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const el = photoRef.current;
    if (el && el.complete && el.naturalWidth && el.naturalHeight) {
      setAspect(el.naturalWidth / el.naturalHeight);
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
        {/* The counter, top right: label above value, the way Apple draws the
            header fields of a store card. */}
        <div
          style={{
            position: "absolute",
            right: pt(20),
            top: pt(G.header.topPt),
            textAlign: "right",
            // The header sits in its own band on the card colour, above the
            // photo: the count is never painted over the picture.
            zIndex: 2,
            background: bg,
            paddingBottom: pt(4),
          }}
        >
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
            {text.count} <span style={{ opacity: 0.55 }}>/</span> {target}
          </div>
        </div>

        {/* The shop's photo: one large block, centred, showing exactly the part
            the owner picked in the crop tool. A shop with no photo gets its name
            here instead, so the card never opens with nothing at the top. */}
        <div
          data-card-photo
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            top: pt(G.photo.topPt),
            width: pt(G.photo.widthPt),
            height: pt(G.photo.heightPt),
            overflow: "hidden",
            backgroundColor: bg,
          }}
        >
          {stripUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={photoRef}
              src={stripUrl}
              alt=""
              onLoad={(e) => {
                const el = e.currentTarget;
                if (el.naturalWidth && el.naturalHeight) setAspect(el.naturalWidth / el.naturalHeight);
              }}
              style={{ width: "100%", height: "100%", display: "block", ...cropBandStyle(stripCrop, aspect, G.photo.widthPt / G.photo.heightPt) }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: `0 ${pt(16)}`,
                boxSizing: "border-box",
              }}
            >
              <span
                dir="auto"
                style={{
                  fontSize: pt(30),
                  fontWeight: 700,
                  lineHeight: 1.1,
                  textAlign: "center",
                  color: fg,
                  display: "-webkit-box",
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {shopName}
              </span>
            </div>
          )}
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
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={labelStyle}>{lang === "ar" ? "العضو" : "MEMBER"}</div>
            <div
              dir="auto"
              style={{
                fontSize: pt(G.fields.valueSizePt),
                fontWeight: 500,
                marginTop: pt(4),
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {memberName}
            </div>
          </div>
          <div style={{ minWidth: 0, flex: 1, textAlign: "right" }}>
            <div style={labelStyle}>{text.rewardLabel}</div>
            <div
              dir="auto"
              style={{
                fontSize: pt(G.fields.valueSizePt),
                fontWeight: 500,
                marginTop: pt(4),
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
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
