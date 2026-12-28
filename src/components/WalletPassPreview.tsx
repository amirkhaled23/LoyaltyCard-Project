"use client";

import { cropStyle, pt, stripDeep, WALLET_GEOMETRY as G, walletCardText } from "@/lib/wallet-card";
import { CardScaler } from "@/components/CardScaler";

export interface WalletPassPreviewProps {
  shopName: string;
  logoUrl: string | null;
  stripUrl: string | null;
  rewardLabel: string;
  count: number;
  target: number;
  mode: "stamps" | "points";
  bg: string;
  fg: string;
  labelColor: string;
  /** Where the strip sits inside its frame: centre and 1x by default. */
  stripFocusX?: number;
  stripFocusY?: number;
  stripZoom?: number;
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
 * The Apple Wallet storeCard as it will be signed, drawn in the browser.
 *
 * Every position and size comes from WALLET_GEOMETRY in points, converted to
 * container units, so the card is the same shape at 280px wide on a phone and at
 * 420px beside the settings. Nothing here is a second design: the pass builder
 * reads the same geometry object.
 *
 * The layout stays left-to-right in Arabic too, because that is how the pass
 * itself is laid out; only the words inside it follow their own direction.
 */
export function WalletPassPreview({
  shopName,
  logoUrl,
  stripUrl,
  rewardLabel,
  count,
  target,
  mode,
  bg,
  fg,
  labelColor,
  stripFocusX = 50,
  stripFocusY = 50,
  stripZoom = 1,
  qrSvg,
  code,
  logoFit = "cover",
  lang = "en",
}: WalletPassPreviewProps) {
  const text = walletCardText({ mode, count, target, rewardLabel, lang });
  const labelStyle = {
    fontSize: pt(G.field.labelPt),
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
      {/* logo */}
      <div
        style={{
          position: "absolute",
          left: pt(G.paddingPt),
          top: pt(G.header.topPt),
          width: pt(G.header.logoPt),
          height: pt(G.header.logoPt),
          borderRadius: pt(9),
          overflow: "hidden",
          backgroundColor: logoUrl ? "#FFFFFF" : stripDeep(bg),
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
            style={{ width: "100%", height: "100%", objectFit: logoFit }}
          />
        ) : (
          <span style={{ color: fg, fontSize: pt(20), fontWeight: 700 }}>
            {(shopName || "?").trim().charAt(0).toUpperCase()}
          </span>
        )}
      </div>

      {/* shop name, beside the logo */}
      <div
        style={{
          position: "absolute",
          left: pt(G.paddingPt + G.header.logoPt + G.header.gapPt),
          top: pt(G.header.topPt),
          height: pt(G.header.logoPt),
          display: "flex",
          alignItems: "center",
          maxWidth: pt(375 - G.paddingPt - 20 - G.header.logoPt - G.header.gapPt - 74),
        }}
      >
        <span
          dir="auto"
          style={{
            fontSize: pt(G.header.namePt),
            fontWeight: 600,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {shopName}
        </span>
      </div>

      {/* the counter, top right. Inset past the corner radius (12pt) so the
          rounded corner never shaves the label or the number, at any width. */}
      <div
        style={{
          position: "absolute",
          right: pt(20),
          top: pt(16),
          textAlign: "right",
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
          {text.count}
        </div>
      </div>

      {/* strip, full bleed */}
      <div
        style={{
          position: "absolute",
          top: pt(G.strip.topPt),
          left: 0,
          right: 0,
          height: pt(G.strip.heightPt),
          overflow: "hidden",
        }}
      >
        {stripUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={stripUrl}
            alt=""
            style={{ width: "100%", height: "100%", ...cropStyle(stripFocusX, stripFocusY, stripZoom) }}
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
                lineHeight: 1.15,
                textAlign: "center",
                color: fg,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {shopName}
            </span>
          </div>
        )}
      </div>

      {/* progress */}
      <div style={{ position: "absolute", left: pt(G.paddingPt), top: pt(G.progress.labelPt) }}>
        <div style={labelStyle}>{text.progressLabel}</div>
        <div
          dir={lang === "ar" ? "rtl" : "ltr"}
          style={{
            fontSize: pt(G.field.valuePt),
            fontWeight: 600,
            marginTop: pt(3),
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {text.progressValue}
        </div>
      </div>

      {/* reward */}
      <div style={{ position: "absolute", left: pt(G.paddingPt), top: pt(G.reward.labelPt) }}>
        <div style={labelStyle}>{text.rewardLabel}</div>
        <div
          dir="auto"
          style={{
            fontSize: pt(G.field.valuePt),
            fontWeight: 600,
            marginTop: pt(3),
            maxWidth: pt(375 - G.paddingPt * 2),
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {text.rewardValue}
        </div>
      </div>

      {/* QR on a white tile */}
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
            // It carries a viewBox and no width/height, so it is told to fill the
            // tile here rather than falling back to its intrinsic size.
            dangerouslySetInnerHTML={{
              __html: qrSvg.replace(
                "<svg ",
                '<svg style="width:100%;height:100%;display:block" '
              ),
            }}
          />
        ) : null}
      </div>

      {/* the code under it */}
      <div
        style={{
          position: "absolute",
          top: pt(G.code.topPt),
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: pt(G.code.sizePt),
          letterSpacing: pt(0.9),
          color: labelColor,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {code}
      </div>
    </div>
    </CardScaler>
  );
}
