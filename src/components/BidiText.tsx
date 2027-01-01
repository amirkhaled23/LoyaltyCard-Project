import React from "react";

const LATIN_BRAND_RE =
  /(Apple Wallet|Google Wallet|Google Maps|Vodafone Cash|Review Shield|Spin-to-Win|Bio Link|InstaPay|Paymob|WhatsApp|iPhone|Android|Apple|Google|Revio|Seal|Wi-Fi|POS|PIN|QR|VIP|EGP|ROI|A5)/g;

/**
 * Wraps Latin brand/product terms inside Arabic sentences in a bidi isolate
 * (<bdi dir="ltr">) so RTL word order never jumps around them.
 * Leaves English strings completely untouched.
 */
export function BidiText({
  text,
  lang,
}: {
  text: string;
  lang: "en" | "ar";
}): React.ReactNode {
  if (lang !== "ar") return text;
  const parts = text.split(LATIN_BRAND_RE);
  if (parts.length <= 1) return text;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <bdi key={idx} dir="ltr" className="inline">
        {part}
      </bdi>
    ) : (
      part
    )
  );
}
