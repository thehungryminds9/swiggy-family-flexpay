"use client";

/**
 * Lightweight pure-CSS winter snowfall overlay shared across every screen.
 * Mixes soft glowing snow dots with delicate icy crystal flakes.
 * Deterministic coordinates ensure 0 hydration mismatches and smooth 60fps performance.
 */
const SNOWFLAKES = [
  { left: "3%", size: 5, duration: "11s", delay: "-1s", opacity: 0.78, crystal: false },
  { left: "9%", size: 12, duration: "15s", delay: "-6s", opacity: 0.55, crystal: true },
  { left: "16%", size: 6, duration: "13s", delay: "-3s", opacity: 0.7, crystal: false },
  { left: "23%", size: 4, duration: "16s", delay: "-9s", opacity: 0.55, crystal: false },
  { left: "30%", size: 11, duration: "14s", delay: "-4s", opacity: 0.52, crystal: true },
  { left: "37%", size: 4.5, duration: "12s", delay: "-11s", opacity: 0.6, crystal: false },
  { left: "44%", size: 6, duration: "12.5s", delay: "-2s", opacity: 0.68, crystal: false },
  { left: "51%", size: 13, duration: "16.5s", delay: "-7s", opacity: 0.48, crystal: true },
  { left: "58%", size: 5.5, duration: "11.5s", delay: "-5s", opacity: 0.75, crystal: false },
  { left: "65%", size: 4, duration: "17s", delay: "-12s", opacity: 0.52, crystal: false },
  { left: "72%", size: 12, duration: "14.2s", delay: "-8s", opacity: 0.55, crystal: true },
  { left: "79%", size: 4.5, duration: "12s", delay: "-1.5s", opacity: 0.65, crystal: false },
  { left: "86%", size: 6, duration: "15s", delay: "-10s", opacity: 0.72, crystal: false },
  { left: "92%", size: 11, duration: "13.5s", delay: "-3.5s", opacity: 0.5, crystal: true },
  { left: "97%", size: 5, duration: "16s", delay: "-6.5s", opacity: 0.64, crystal: false },
] as const;

export function WinterSnowOverlay() {
  return (
    <div
      aria-hidden="true"
      className="winter-snow-layer pointer-events-none fixed inset-0 z-[45] overflow-hidden"
    >
      {SNOWFLAKES.map((f, i) =>
        f.crystal ? (
          <span
            key={i}
            className="winter-crystal"
            style={{
              left: f.left,
              fontSize: `${f.size}px`,
              opacity: f.opacity,
              animationDuration: f.duration,
              animationDelay: f.delay,
            }}
          >
            ❄
          </span>
        ) : (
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
        )
      )}
    </div>
  );
}
