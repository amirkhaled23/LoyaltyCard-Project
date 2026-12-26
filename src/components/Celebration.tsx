"use client";

const BALLOONS = [
  { left: 6, size: 16, delay: 0, duration: 1700, color: "#E8B04B" },
  { left: 16, size: 12, delay: 220, duration: 1500, color: "#D96C6C" },
  { left: 26, size: 18, delay: 90, duration: 1900, color: "#7BAE7F" },
  { left: 36, size: 13, delay: 340, duration: 1600, color: "#6C8CD9" },
  { left: 45, size: 15, delay: 150, duration: 1800, color: "#E8B04B" },
  { left: 55, size: 12, delay: 400, duration: 1450, color: "#C77DBB" },
  { left: 64, size: 17, delay: 60, duration: 1850, color: "#D96C6C" },
  { left: 74, size: 13, delay: 280, duration: 1550, color: "#7BAE7F" },
  { left: 84, size: 16, delay: 120, duration: 1750, color: "#6C8CD9" },
  { left: 92, size: 12, delay: 360, duration: 1650, color: "#E8B04B" },
  { left: 11, size: 14, delay: 480, duration: 1950, color: "#C77DBB" },
  { left: 69, size: 14, delay: 520, duration: 1500, color: "#D96C6C" },
];

/** Cheap CSS balloons. Runs once, never blocks a tap, silent under reduced motion. */
export function Celebration({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-40 pointer-events-none overflow-hidden"
    >
      {BALLOONS.map((b, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            left: `${b.left}%`,
            top: 0,
            width: b.size,
            height: Math.round(b.size * 1.18),
            background: b.color,
            borderRadius: "50% 50% 50% 50% / 58% 58% 42% 42%",
            opacity: 0,
            animation: `balloon-fall ${b.duration}ms cubic-bezier(.35,.1,.6,1) ${b.delay}ms forwards`,
          }}
        >
          <span
            style={{
              position: "absolute",
              left: "50%",
              top: "100%",
              width: 1,
              height: 12,
              background: "rgba(28,25,23,.28)",
            }}
          />
        </span>
      ))}
    </div>
  );
}
