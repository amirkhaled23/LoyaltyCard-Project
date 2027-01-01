import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Seal — See your shop's card in 30 seconds";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function DemoOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FBF8F4",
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
          <div style={{ fontSize: 34, fontWeight: 700, color: "#1C1917" }}>
            Seal
          </div>
          <div
            style={{
              marginLeft: "auto",
              padding: "10px 22px",
              borderRadius: 999,
              backgroundColor: "#FFFFFF",
              border: "2px solid #EAE4DC",
              fontSize: 20,
              fontWeight: 600,
              color: "#A8532A",
            }}
          >
            Interactive Card Studio
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.08,
              color: "#1C1917",
              maxWidth: 940,
            }}
          >
            <span>See your shop&apos;s card</span>
            <span style={{ color: "#A8532A" }}>in 30 seconds.</span>
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#78716C", maxWidth: 860, lineHeight: 1.4 }}>
            Type your shop name, pick your brand colour, and preview your customer card, Wallet alert, and Bio link live.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #EAE4DC",
            paddingTop: 28,
            fontSize: 22,
            color: "#78716C",
            fontWeight: 600,
          }}
        >
          <span>14-day free trial · No credit card required</span>
          <span style={{ color: "#A8532A" }}>seal-eg.vercel.app/demo</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
