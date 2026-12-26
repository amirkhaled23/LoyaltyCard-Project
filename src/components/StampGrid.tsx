import { hexWithAlpha } from "@/lib/color";

interface StampGridProps {
  stamps: number;
  target: number;
  brandColor: string;
  size?: "card" | "sheet";
  lightBg?: boolean;
  businessType?: string;
}

const BUSINESS_ICONS: Record<string, string> = {
  cafe: "☕",
  barber: "✂️",
  restaurant: "🍔",
  general: "⭐",
};

export function StampGrid({
  stamps,
  target,
  brandColor,
  size = "card",
  lightBg = false,
  businessType,
}: StampGridProps) {
  const circleSize = size === "card" ? "w-[44px] h-[44px]" : "w-[32px] h-[32px]";
  const iconSize = size === "card" ? 16 : 13;
  const emptyBorder = lightBg
    ? "border-[1.5px] border-[#1C1917]/30"
    : "border-[1.5px] border-white/35";
  const filledBg = lightBg ? "bg-[#1C1917]" : "bg-white";
  const glyphColor = lightBg ? "#FFFFFF" : brandColor;

  const colsClass =
    target <= 6
      ? "grid-cols-6"
      : target === 8
      ? "grid-cols-4"
      : target <= 10
      ? "grid-cols-5"
      : "grid-cols-4";

  return (
    <div
      className={`grid ${colsClass} gap-3 justify-items-center mx-auto w-fit`}
      role="img"
      aria-label={`${stamps} من ${target}`}
    >
      {Array.from({ length: target }).map((_, i) => {
        const filled = i < stamps;
        return (
          <div
            key={i}
            className={`${circleSize} rounded-full flex items-center justify-center transition-transform duration-150 ease-out ${
              filled
                ? `${filledBg} animate-stamp-pop`
                : emptyBorder
            }`}
            style={
              filled && !lightBg
                ? { boxShadow: `0 1px 3px ${hexWithAlpha("#1C1917", 0.14)}` }
                : undefined
            }
          >
            {filled && (
              <svg
                width={iconSize}
                height={iconSize}
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 3C7.5 3 4.5 6.8 4.5 11.5C4.5 16.5 8 21 12 21C16.5 21 19.5 17.2 19.5 12.5C19.5 7.5 16 3 12 3Z"
                  fill={glyphColor}
                />
                <path
                  d="M12.5 5.2C11.2 8.2 13.8 11.8 11.5 18.8"
                  stroke={lightBg ? "#1C1917" : "#FFFFFF"}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}
