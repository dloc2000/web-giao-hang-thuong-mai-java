import type { CSSProperties } from "react";

interface SnowFlakeConfig {
  left: string;
  size: string;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
  glyph: string;
}

const SNOWFLAKES: SnowFlakeConfig[] = [
  { left: "3%", size: "15px", duration: "13s", delay: "-1s", drift: "26px", opacity: 0.9, glyph: "❄" },
  { left: "7%", size: "8px", duration: "10s", delay: "-5s", drift: "-18px", opacity: 0.75, glyph: "•" },
  { left: "12%", size: "12px", duration: "15s", delay: "-3s", drift: "30px", opacity: 0.85, glyph: "✻" },
  { left: "16%", size: "9px", duration: "11s", delay: "-8s", drift: "-22px", opacity: 0.7, glyph: "•" },
  { left: "21%", size: "17px", duration: "14s", delay: "-2s", drift: "34px", opacity: 0.82, glyph: "❄" },
  { left: "26%", size: "10px", duration: "12s", delay: "-6s", drift: "-24px", opacity: 0.72, glyph: "❅" },
  { left: "31%", size: "7px", duration: "9.5s", delay: "-4s", drift: "20px", opacity: 0.68, glyph: "•" },
  { left: "36%", size: "14px", duration: "16s", delay: "-9s", drift: "-28px", opacity: 0.85, glyph: "❄" },
  { left: "41%", size: "9px", duration: "11.5s", delay: "-1.5s", drift: "22px", opacity: 0.7, glyph: "✻" },
  { left: "46%", size: "16px", duration: "14.5s", delay: "-7s", drift: "-32px", opacity: 0.88, glyph: "❄" },
  { left: "51%", size: "8px", duration: "10.5s", delay: "-3.5s", drift: "18px", opacity: 0.7, glyph: "•" },
  { left: "56%", size: "13px", duration: "15.5s", delay: "-10s", drift: "-26px", opacity: 0.8, glyph: "❅" },
  { left: "61%", size: "10px", duration: "12.5s", delay: "-2.5s", drift: "24px", opacity: 0.74, glyph: "•" },
  { left: "66%", size: "18px", duration: "13.5s", delay: "-6.5s", drift: "-30px", opacity: 0.86, glyph: "❄" },
  { left: "71%", size: "9px", duration: "11s", delay: "-4.5s", drift: "20px", opacity: 0.72, glyph: "✻" },
  { left: "76%", size: "14px", duration: "15s", delay: "-8.5s", drift: "-22px", opacity: 0.84, glyph: "❄" },
  { left: "81%", size: "8px", duration: "10s", delay: "-1.2s", drift: "26px", opacity: 0.68, glyph: "•" },
  { left: "86%", size: "16px", duration: "14s", delay: "-5.5s", drift: "-28px", opacity: 0.88, glyph: "❄" },
  { left: "91%", size: "11px", duration: "12s", delay: "-7.5s", drift: "18px", opacity: 0.75, glyph: "❅" },
  { left: "95%", size: "14px", duration: "13s", delay: "-3.2s", drift: "-20px", opacity: 0.8, glyph: "❄" },
  { left: "14%", size: "11px", duration: "17s", delay: "-12s", drift: "28px", opacity: 0.65, glyph: "❅" },
  { left: "49%", size: "12px", duration: "16.5s", delay: "-11s", drift: "-24px", opacity: 0.68, glyph: "✻" },
  { left: "74%", size: "10px", duration: "18s", delay: "-13s", drift: "22px", opacity: 0.64, glyph: "•" },
  { left: "89%", size: "13px", duration: "16s", delay: "-10.5s", drift: "-26px", opacity: 0.72, glyph: "❄" },
];

function ChristmasTree({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Tree Trunk */}
      <rect x="86" y="216" width="28" height="34" rx="4" fill="#5b3a24" />
      <rect x="92" y="216" width="10" height="34" rx="2" fill="#6f482e" opacity="0.7" />

      {/* Bottom Tier */}
      <path d="M100 112 L22 218 H178 Z" fill="#073123" />
      <path d="M100 112 L100 218 H178 Z" fill="#0b4d36" opacity="0.85" />
      {/* Snow Trim */}
      <path d="M35 202 Q58 214 82 203 Q100 214 120 204 Q146 214 166 202 L178 218 H22 Z" fill="#eef6f3" opacity="0.9" />

      {/* Middle Tier */}
      <path d="M100 66 L36 164 H164 Z" fill="#0b4d36" />
      <path d="M100 66 L100 164 H164 Z" fill="#0f6b4a" opacity="0.9" />
      {/* Snow Trim */}
      <path d="M47 148 Q70 160 100 149 Q130 160 153 148 L164 164 H36 Z" fill="#eef6f3" opacity="0.92" />

      {/* Top Tier */}
      <path d="M100 26 L54 108 H146 Z" fill="#0f6b4a" />
      <path d="M100 26 L100 108 H146 Z" fill="#1b945e" opacity="0.88" />
      {/* Snow Cap */}
      <path d="M68 83 Q84 92 100 84 Q116 92 132 83 L100 26 Z" fill="#f4faf8" opacity="0.22" />

      {/* Golden Star */}
      <path
        d="M100 4 L105.6 16.5 L119 17.8 L108.9 26.8 L111.8 40 L100 33 L88.2 40 L91.1 26.8 L81 17.8 L94.4 16.5 Z"
        fill="#f5b301"
      />
      <path
        d="M100 8 L104 17 L114 18 L106.5 24.5 L108.5 34 L100 29 Z"
        fill="#fde68a"
        opacity="0.7"
      />

      {/* Twinkling Lights & Ornaments */}
      <circle
        cx="84"
        cy="82"
        r="5.5"
        fill="#dc2626"
        className="noel-light"
        style={{ "--light-duration": "2.4s", "--light-delay": "0s" } as CSSProperties}
      />
      <circle
        cx="118"
        cy="94"
        r="5"
        fill="#fbbf24"
        className="noel-light"
        style={{ "--light-duration": "2.9s", "--light-delay": "0.6s" } as CSSProperties}
      />
      <circle
        cx="72"
        cy="132"
        r="5.5"
        fill="#fbbf24"
        className="noel-light"
        style={{ "--light-duration": "2.2s", "--light-delay": "1.1s" } as CSSProperties}
      />
      <circle
        cx="106"
        cy="126"
        r="6"
        fill="#dc2626"
        className="noel-light"
        style={{ "--light-duration": "3.1s", "--light-delay": "0.3s" } as CSSProperties}
      />
      <circle
        cx="132"
        cy="140"
        r="5"
        fill="#f8fafc"
        className="noel-light"
        style={{ "--light-duration": "2.5s", "--light-delay": "1.4s" } as CSSProperties}
      />
      <circle
        cx="58"
        cy="184"
        r="6"
        fill="#dc2626"
        className="noel-light"
        style={{ "--light-duration": "2.7s", "--light-delay": "0.9s" } as CSSProperties}
      />
      <circle
        cx="94"
        cy="178"
        r="5.5"
        fill="#f8fafc"
        className="noel-light"
        style={{ "--light-duration": "2.3s", "--light-delay": "0.2s" } as CSSProperties}
      />
      <circle
        cx="126"
        cy="188"
        r="6"
        fill="#fbbf24"
        className="noel-light"
        style={{ "--light-duration": "3s", "--light-delay": "1.6s" } as CSSProperties}
      />
      <circle
        cx="150"
        cy="196"
        r="5"
        fill="#dc2626"
        className="noel-light"
        style={{ "--light-duration": "2.6s", "--light-delay": "0.5s" } as CSSProperties}
      />

      {/* Gift Boxes */}
      <g>
        <rect x="38" y="226" width="32" height="24" rx="3" fill="#b91c1c" />
        <rect x="51" y="226" width="6" height="24" fill="#fde68a" />
        <rect x="36" y="222" width="36" height="6" rx="2" fill="#dc2626" />
      </g>
      <g>
        <rect x="128" y="230" width="28" height="20" rx="3" fill="#0f6b4a" />
        <rect x="139" y="230" width="6" height="20" fill="#fde68a" />
        <rect x="126" y="226" width="32" height="5" rx="2" fill="#1b945e" />
      </g>
    </svg>
  );
}

export function NoelBackdrop() {
  return (
    <>
      {/* Background Trees & Snow Hills (behind UI content) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        {/* Soft snow hills along the bottom edge */}
        <svg
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 h-28 w-full opacity-90 sm:h-36"
        >
          <path
            d="M0 78 Q240 24 510 74 T1020 68 Q1260 32 1440 72 V160 H0 Z"
            fill="#d9ebe3"
          />
          <path
            d="M0 108 Q360 66 720 106 T1440 94 V160 H0 Z"
            fill="#ffffff"
            opacity="0.78"
          />
        </svg>

        {/* Left Christmas Tree Cluster */}
        <ChristmasTree className="absolute -bottom-2 -left-10 w-44 opacity-80 sm:-left-6 sm:w-56 md:w-64" />
        <ChristmasTree className="absolute -bottom-1 left-20 hidden w-36 opacity-60 lg:block" />

        {/* Right Christmas Tree Cluster */}
        <ChristmasTree className="absolute -bottom-2 -right-10 w-44 opacity-80 sm:-right-6 sm:w-56 md:w-64" />
        <ChristmasTree className="absolute -bottom-1 right-20 hidden w-36 opacity-60 lg:block" />
      </div>

      {/* Gentle Falling Snow (non-blocking, softly drifting over canvas) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
      >
        {SNOWFLAKES.map((flake, idx) => (
          <span
            key={idx}
            className="noel-snowflake"
            style={
              {
                left: flake.left,
                fontSize: flake.size,
                "--snow-duration": flake.duration,
                "--snow-delay": flake.delay,
                "--snow-drift": flake.drift,
                "--snow-opacity": flake.opacity,
              } as CSSProperties
            }
          >
            {flake.glyph}
          </span>
        ))}
      </div>
    </>
  );
}
