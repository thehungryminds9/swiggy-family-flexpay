"use client";

interface CutePenguinProps {
  className?: string;
  size?: number;
  animate?: boolean;
}

/**
 * Handcrafted SVG cute winter penguin mascot wearing a cozy Swiggy-orange scarf.
 * Pure vector — razor sharp on Retina/Android displays, zero external asset lag.
 */
export function CutePenguin({
  className = "",
  size = 112,
  animate = true,
}: CutePenguinProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${animate ? "penguin-waddle" : ""} ${className}`}
    >
      {/* Soft snow shadow underneath */}
      <ellipse cx="60" cy="108" rx="30" ry="6" fill="#BBD6EC" opacity="0.7" />

      {/* Cute orange feet */}
      <ellipse cx="47" cy="104" rx="10" ry="5.5" fill="#FF7A2F" />
      <ellipse cx="73" cy="104" rx="10" ry="5.5" fill="#FF7A2F" />

      {/* Left flipper (resting) */}
      <ellipse
        cx="26"
        cy="68"
        rx="9"
        ry="19"
        transform="rotate(24 26 68)"
        fill="#1E293B"
      />

      {/* Right flipper (friendly waving!) */}
      <g className={animate ? "penguin-wave" : ""}>
        <ellipse
          cx="94"
          cy="58"
          rx="9"
          ry="19"
          transform="rotate(-38 94 58)"
          fill="#1E293B"
        />
      </g>

      {/* Plump penguin body */}
      <ellipse cx="60" cy="65" rx="33" ry="40" fill="#1E293B" />

      {/* Head subtle highlight */}
      <ellipse cx="52" cy="34" rx="16" ry="10" fill="#334155" opacity="0.45" />

      {/* Cozy fluffy white belly & face heart-shape */}
      <ellipse cx="60" cy="74" rx="23" ry="27" fill="#FFFFFF" />
      <circle cx="50" cy="44" r="13" fill="#FFFFFF" />
      <circle cx="70" cy="44" r="13" fill="#FFFFFF" />
      <ellipse cx="60" cy="49" rx="18" ry="11" fill="#FFFFFF" />

      {/* Little winter beanie pom-pom hat (sky blue & white!) */}
      <path
        d="M36 33C38 18 48 12 60 12C72 12 82 18 84 33H36Z"
        fill="#0EA5E9"
      />
      <rect x="33" y="29" width="54" height="8" rx="4" fill="#FFFFFF" />
      <rect
        x="33"
        y="29"
        width="54"
        height="8"
        rx="4"
        stroke="#BAE6FD"
        strokeWidth="1.5"
      />
      <circle cx="60" cy="10" r="6" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />

      {/* Rosy winter cheeks */}
      <ellipse cx="44" cy="49" rx="4.5" ry="2.8" fill="#FDA4AF" opacity="0.7" />
      <ellipse cx="76" cy="49" rx="4.5" ry="2.8" fill="#FDA4AF" opacity="0.7" />

      {/* Cute expressive eyes with tiny shine */}
      <g className={animate ? "penguin-blink" : ""}>
        <circle cx="50" cy="43.5" r="3.8" fill="#0F172A" />
        <circle cx="51.3" cy="42.1" r="1.4" fill="#FFFFFF" />
        <circle cx="70" cy="43.5" r="3.8" fill="#0F172A" />
        <circle cx="71.3" cy="42.1" r="1.4" fill="#FFFFFF" />
      </g>

      {/* Cute tiny rounded orange beak */}
      <path
        d="M54 48.5C54 46.5 66 46.5 66 48.5C66 51.5 62.5 54 60 54C57.5 54 54 51.5 54 48.5Z"
        fill="#FF6B1A"
      />

      {/* Cozy Swiggy-orange winter scarf! */}
      <path
        d="M32 58C42 64 78 64 88 58C90 62 88 68 83 70C72 74 48 74 37 70C32 68 30 62 32 58Z"
        fill="#FF5200"
      />
      {/* Scarf subtle knit stripe */}
      <path
        d="M38 63.5C49 67.5 71 67.5 82 63.5"
        stroke="#FFD5BD"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="4 4"
      />
      {/* Scarf dangling tail */}
      <g className={animate ? "penguin-scarf-sway" : ""}>
        <path
          d="M70 67L78 86C79 88.5 75.5 91 72 89L65 71Z"
          fill="#E64A00"
        />
        <line
          x1="71"
          y1="82"
          x2="76.5"
          y2="80"
          stroke="#FFD5BD"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
