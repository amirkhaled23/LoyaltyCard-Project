"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Draws a card at its true design size, then scales the whole thing as one unit.
 *
 * The card inside is laid out at exactly `widthPt` × `heightPt` CSS pixels, with
 * every number in it a fixed size in that space. The wrapper measures itself and
 * applies a single `transform: scale()`, so the type, the padding, the corner
 * radius and the artwork all shrink and grow together. That is what stops a
 * label overflowing a corner at one width and not another: at no width is
 * anything laid out differently, it is only magnified.
 *
 * 375pt is the width of an Apple Wallet pass, so at scale 1 the preview is the
 * same geometry as the signed pass.
 */
export function CardScaler({
  widthPt,
  heightPt,
  initialWidthPx,
  className,
  style,
  children,
}: {
  widthPt: number;
  heightPt: number;
  /** Optional hint used during SSR / first paint so the card is visible at 0ms. */
  initialWidthPx?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(
    () => (initialWidthPx ?? Math.round(widthPt * 0.72)) / widthPt
  );

  useIsomorphicLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth <= 0) return;
      const next = el.clientWidth / widthPt;
      setScale((prev) => (Math.abs(next - prev) > 0.001 ? next : prev));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [widthPt]);

  return (
    <div
      ref={box}
      className={className}
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: `${widthPt} / ${heightPt}`,
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: `${widthPt}px`,
          height: `${heightPt}px`,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        {children}
      </div>
    </div>
  );
}
