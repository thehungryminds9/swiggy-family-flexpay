"use client";

/**
 * Lightweight pure-CSS snowfall overlay shared across every screen.
 * Uses deterministic coordinates so SSR/hydration match with zero layout shift.
 */
const SNOWFLAKES = [
  { left: "4%", size: 5, duration: "11s", delay: "-1s", opacity: 0.72 },
  { left: "10%", size: 3.5, duration: "14s", delay: "-6s", opacity: 0.55 },
  { left: "17%", size: 6, duration: "13s", delay: "-3s", opacity: 0.68 },
  { left: "24%", size: 4, duration: "16s", delay: "-9s", opacity: 0.5 },
  { left: "31%", size: 5, duration: "12s", delay: "-4s", opacity: 0.7 },
  { left: "38%", size: 3, duration: "15s", delay: "-11s", opacity: 0.45 },
  { left: "45%", size: 5.5, duration: "12.5s", delay: "-2s", opacity: 0.65 },
  { left: "52%", size: 4, duration: "14.5s", delay: "-7s", opacity: 0.58 },
  { left: "59%", size: 6, duration: "11.5s", delay: "-5s", opacity: 0.75 },
  { left: "66%", size: 3.5, duration: "17s", delay: "-12s", opacity: 0.5 },
  { left: "72%", size: 5, duration: "13.5s", delay: "-8s", opacity: 0.68 },
  { left: "79%", size: 4, duration: "12s", delay: "-1.5s", opacity: 0.6 },
  { left: "86%", size: 5.5, duration: "15s", delay: "-10s", opacity: 0.7 },
  { left: "92%", size: 3.5, duration: "13s", delay: "-3.5s", opacity: 0.52 },
  { left: "97%", size: 4.5, duration: "16s", delay: "-6.5s", opacity: 0.62 },
] as const;

export function WinterSnowOverlay() {
  return (
    <div
      aria-hidden="true"
      className="winter-snow-layer pointer-events-none fixed inset-0 z-[45] overflow-hidden"
    >
      {SNOWFLAKES.map((f, i) => (
        <span
          key={i}
          className="winter-snowflake"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            animationDuration: f.duration,
            animationDelay: f.delay,
          }}
        />
      ))}
    </div>
  );
}
