"use client";

/**
 * The shapes a shop can put on a ladder rung. One library for every kind of
 * shop: a cafe picks the cup, a barber the scissors, a restaurant the pizza.
 * Each is a small stroke drawing so it reads at 14px inside a card circle.
 */

export interface RewardIconDef {
  id: string;
  label: string;
  labelAr: string;
}

export const REWARD_ICONS: RewardIconDef[] = [
  { id: "cup", label: "Coffee", labelAr: "قهوة" },
  { id: "tea", label: "Tea", labelAr: "شاي" },
  { id: "cake", label: "Cake", labelAr: "حلوى" },
  { id: "pizza", label: "Pizza", labelAr: "بيتزا" },
  { id: "burger", label: "Burger", labelAr: "برجر" },
  { id: "sandwich", label: "Sandwich", labelAr: "ساندويتش" },
  { id: "scissors", label: "Scissors", labelAr: "مقص" },
  { id: "razor", label: "Razor", labelAr: "ماكينة" },
  { id: "flower", label: "Flower", labelAr: "زهرة" },
  { id: "star", label: "Star", labelAr: "نجمة" },
  { id: "heart", label: "Heart", labelAr: "قلب" },
  { id: "crown", label: "Crown", labelAr: "تاج" },
  { id: "gift", label: "Gift", labelAr: "هدية" },
  { id: "sparkle", label: "Sparkle", labelAr: "لمعة" },
];

/** A rung with no icon gets a plain star: never an empty slot. */
export const DEFAULT_REWARD_ICON = "star";

export function isRewardIcon(id: unknown): boolean {
  return typeof id === "string" && REWARD_ICONS.some((icon) => icon.id === id);
}

export function RewardIcon({
  id,
  size = 14,
  color = "currentColor",
  strokeWidth = 1.7,
}: {
  id?: string | null;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const name = isRewardIcon(id) ? (id as string) : DEFAULT_REWARD_ICON;
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "cup":
      return (
        <svg {...common}>
          <path d="M5 9h10v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9Z" />
          <path d="M15 10.5h1.8a2.2 2.2 0 1 1 0 4.4H15" />
          <path d="M9 3.5v2.2M12.5 3v2.7" />
        </svg>
      );
    case "tea":
      return (
        <svg {...common}>
          <path d="M5 9h10v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9Z" />
          <path d="M15 10.5h1.8a2.2 2.2 0 1 1 0 4.4H15" />
          <path d="M12 4v3" />
          <path d="M10.6 6.2h2.8" />
        </svg>
      );
    case "cake":
      return (
        <svg {...common}>
          <path d="M4 20h16" />
          <path d="M6 20v-6h12v6" />
          <path d="M6 17c1.6 1.2 3.2 1.2 4.8 0s3.2-1.2 4.8 0 3.2 1.2 2.4 0" />
          <path d="M12 14v-3" />
          <path d="M12 11c1.6 0 1.6-2.6 0-2.6S10.4 11 12 11Z" />
        </svg>
      );
    case "pizza":
      return (
        <svg {...common}>
          <path d="M12 3.5 20 19l-8-3.2L4 19 12 3.5Z" />
          <path d="M10.5 10.5h.01M13.5 13.5h.01" />
        </svg>
      );
    case "burger":
      return (
        <svg {...common}>
          <path d="M4 9.5a8 8 0 0 1 16 0Z" />
          <path d="M4 13.5h16" />
          <path d="M4 17h16v1.5H4z" />
        </svg>
      );
    case "sandwich":
      return (
        <svg {...common}>
          <path d="M4 17.5 12 6l8 11.5Z" />
          <path d="M4 17.5h16" />
          <path d="M8.5 13h7" />
        </svg>
      );
    case "scissors":
      return (
        <svg {...common}>
          <circle cx="6" cy="17" r="2.2" />
          <circle cx="18" cy="17" r="2.2" />
          <path d="M7.6 15.4 18 4M16.4 15.4 6 4" />
        </svg>
      );
    case "razor":
      return (
        <svg {...common}>
          <path d="M6.5 4.5h11v4.5h-11z" />
          <path d="M12 9v11" />
          <path d="M6.5 6.75h11" />
        </svg>
      );
    case "flower":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="2" />
          <path d="M12 10c0-2.2.9-3.5 2.4-3.5S16.8 8 15.6 9.6M12 14c0 2.2-.9 3.5-2.4 3.5S7.2 16 8.4 14.4M10 12c-2.2 0-3.5-.9-3.5-2.4S8 7.2 9.6 8.4M14 12c2.2 0 3.5.9 3.5 2.4S16 16.8 14.4 15.6" />
        </svg>
      );
    case "heart":
      return (
        <svg {...common}>
          <path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9Z" />
        </svg>
      );
    case "crown":
      return (
        <svg {...common}>
          <path d="M4 18h16l-1.3-9-4.4 3.3L12 5.5 9.7 12.3 5.3 9 4 18Z" />
        </svg>
      );
    case "gift":
      return (
        <svg {...common}>
          <path d="M4.5 11h15v9h-15z" />
          <path d="M4 7.5h16V11H4z" />
          <path d="M12 7.5V20" />
          <path d="M12 7.5C10.2 7.5 8.8 6.4 8.8 5.2S10.4 3.4 12 7.5Zm0 0c1.8 0 3.2-1.1 3.2-2.3S13.6 3.4 12 7.5Z" />
        </svg>
      );
    case "sparkle":
      return (
        <svg {...common}>
          <path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18.2l-1.8-5.6L4.5 10.8 10.2 9 12 3.5Z" />
        </svg>
      );
    case "star":
    default:
      return (
        <svg {...common}>
          <path d="m12 4 2.4 5.1 5.6.7-4.1 3.8 1.1 5.4-5-2.8-5 2.8 1.1-5.4L4 9.8l5.6-.7L12 4Z" />
        </svg>
      );
  }
}
