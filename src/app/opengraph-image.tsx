import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Seal — Turn Every Visit Into a Reason to Come Back";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F7F3EF",
          padding: "72px 80px",
          fontFamily: "system-ui, sans-serif",
          borderTop: "12px solid #A8532A",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              backgroundColor: "#A8532A",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFFFF",
              fontSize: 30,
              fontWeight: 700,
            }}
          >
            S
          </div>
          <div style={{ fontSize: 34, fontWeight: 700, color: "#24211F" }}>
            Seal
          </div>
          <div
            style={{
              marginLeft: "auto",
              padding: "10px 22px",
              borderRadius: 999,
              backgroundColor: "#FFFFFF",
              border: "2px solid #E7DFD6",
              fontSize: 20,
              fontWeight: 600,
              color: "#A8532A",
            }}
          >
            Digital Loyalty Platform
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 66,
              fontWeight: 800,
              lineHeight: 1.08,
              color: "#24211F",
              maxWidth: 940,
            }}
          >
            <span>Turn Every Visit Into a</span>
            <span style={{ color: "#A8532A" }}>Reason to Come Back.</span>
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#5C554E", maxWidth: 860, lineHeight: 1.4 }}>
            Digital loyalty cards, QR stamping, Google Wallet alerts and repeat-visit analytics — no app required.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #E7DFD6",
            paddingTop: 28,
            fontSize: 22,
            color: "#5C554E",
            fontWeight: 600,
          }}
        >
          <span>14-day free trial · 399 EGP / month · Cancel anytime</span>
          <span style={{ color: "#A8532A" }}>seal-eg.vercel.app</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
