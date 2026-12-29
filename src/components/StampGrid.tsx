import { hexWithAlpha } from "@/lib/color";
import { RewardIcon } from "@/lib/reward-icons";

interface StampGridProps {
  stamps: number;
  target: number;
  brandColor: string;
  size?: "card" | "sheet";
  lightBg?: boolean;
  /** Text colour sitting on the card surface. Defaults to white. */
  textOn?: string;
  businessType?: string;
  /** The shop's chosen shape, drawn in every filled circle. */
  shape?: string;
  lang?: "en" | "ar";
}

/** 4 columns, 5 at a goal of 10, 6 at 12, 3 at 6 (and 5 for a goal of 5). */
function columnsFor(target: number): number {
  if (target === 3) return 3;
  if (target === 5) return 5;
  if (target === 6) return 3;
  if (target === 10) return 5;
  if (target === 12) return 6;
  return 4;
}

export function CupIcon({ size, color }: { size: number; color: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4.5 7.5h10.2v5.9a5.1 5.1 0 0 1-10.2 0V7.5Z"
        fill={color}
      />
      <path
        d="M14.9 9.2h1.9a2.75 2.75 0 1 1 0 5.5h-1.9"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M4.4 20.2h11"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GiftIcon({
  size,
  color,
  filled,
}: {
  size: number;
  color: string;
  filled: boolean;
}) {
  const stroke = filled ? "none" : color;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="9.4"
        width="18"
        height="10.6"
        rx="1.6"
        fill={filled ? color : "none"}
        stroke={stroke}
        strokeWidth="1.6"
      />
      <rect
        x="2.2"
        y="5.2"
        width="19.6"
        height="4.2"
        rx="1.4"
        fill={filled ? color : "none"}
        stroke={stroke}
        strokeWidth="1.6"
      />
      <path
        d="M12 9.4v10.6"
        stroke={filled ? "#FFFFFF" : color}
        strokeWidth="1.6"
      />
      {filled ? (
        <>
          <circle cx="9.1" cy="3.5" r="1.7" fill={color} />
          <circle cx="14.9" cy="3.5" r="1.7" fill={color} />
        </>
      ) : (
        <>
          <path
            d="M12 5.2c-.9-1.3-1.9-2-3-2-1 0-1.8.7-1.8 1.6 0 1.2 1.5 1.9 4.8 1.9Z"
            stroke={color}
            strokeWidth="1.5"
          />
          <path
            d="M12 5.2c.9-1.3 1.9-2 3-2 1 0 1.8.7 1.8 1.6 0 1.2-1.5 1.9-4.8 1.9Z"
            stroke={color}
            strokeWidth="1.5"
          />
        </>
      )}
    </svg>
  );
}

export function StampGrid({
  stamps,
  target,
  brandColor,
  size = "card",
  lightBg = false,
  textOn,
  shape,
  lang = "en",
}: StampGridProps) {
  const cell = size === "card" ? 46 : 38;
  const gap = size === "card" ? 10 : 8;
  const icon = size === "card" ? 20 : 16;
  const on = textOn || (lightBg ? "#1C1917" : "#FFFFFF");
  const cols = columnsFor(target);
  const ring = lightBg ? hexWithAlpha("#1C1917", 0.3) : hexWithAlpha(on, 0.3);
  const filledBg = lightBg ? brandColor : "#FFFFFF";
  const filledIcon = lightBg ? "#FFFFFF" : brandColor;
  const filled = Math.max(0, Math.min(stamps, target));

  return (
    <div
      role="img"
      aria-label={lang === "ar" ? `${filled} من ${target}` : `${filled} of ${target} stamps`}
      className="mx-auto w-full"
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        columnGap: gap,
        rowGap: gap,
        justifyItems: "center",
      }}
    >
      {Array.from({ length: target }).map((_, i) => {
        const isFilled = i < filled;
        const isReward = i === target - 1;
        return (
          <div
            key={i}
            className={`flex items-center justify-center ${
              isFilled ? "stamp-fill" : ""
            }`}
            style={{
              width: "100%",
              maxWidth: cell,
              aspectRatio: "1 / 1",
              borderRadius: 999,
              background: isFilled ? filledBg : "transparent",
              border: isFilled ? "1.5px solid transparent" : `1.5px solid ${ring}`,
            }}
          >
            {isFilled ? (
              isReward ? (
                <GiftIcon size={icon} color={filledIcon} filled />
              ) : (
                <RewardIcon id={shape} size={icon} color={filledIcon} strokeWidth={2.2} />
              )
            ) : isReward ? (
              <GiftIcon
                size={icon}
                color={hexWithAlpha(lightBg ? "#1C1917" : on, 0.45)}
                filled={false}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
