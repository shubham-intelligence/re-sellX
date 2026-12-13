import React from 'react';
import { COLOR_THEMES } from '../utils/ranchiData';
import { ThemeId } from '../utils/pricingAndRules';

interface DoodleBackgroundProps {
  theme: ThemeId;
}

export const DoodleBackground: React.FC<DoodleBackgroundProps> = ({ theme }) => {
  const themeConfig = COLOR_THEMES[theme] || COLOR_THEMES.mango;
  const strokeColor = themeConfig.strokeHex;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
    >
      <svg
        className="h-full w-full opacity-[0.11] dark:opacity-[0.13]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="resellx-whatsapp-doodle-tile"
            width="280"
            height="280"
            patternUnits="userSpaceOnUse"
          >
            <g
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* 1. Open Parcel Box with Sprouting Leaves (Top-Left) */}
              <g transform="translate(22, 24)">
                <path d="M8 22 L24 14 L40 22 L40 42 L24 50 L8 42 Z" />
                <path d="M8 22 L24 30 L40 22" />
                <path d="M24 30 L24 50" />
                <path d="M8 22 L2 16 L18 8 L24 14" />
                <path d="M40 22 L46 16 L30 8 L24 14" />
                {/* Sprouting leaves */}
                <path d="M24 18 L24 3" />
                <path d="M24 10 C16 10 14 3 21 2 C24 2 24 7 24 10 Z" />
                <path d="M24 8 C32 8 34 1 27 0 C24 0 24 5 24 8 Z" />
              </g>

              {/* 2. Price Tag with % (Top-Center) */}
              <g transform="translate(112, 16) rotate(-18)">
                <path d="M6 14 L22 4 L38 4 L38 28 L16 38 L6 24 Z" />
                <circle cx="30" cy="11" r="2.2" />
                <path d="M16 26 L26 16" />
                <circle cx="17" cy="18" r="1.8" />
                <circle cx="25" cy="24" r="1.8" />
              </g>

              {/* 3. Woven Vegetable Basket (Top-Right) */}
              <g transform="translate(202, 20)">
                <path d="M6 24 L46 24 L40 46 L12 46 Z" />
                <path d="M12 24 C12 8 40 8 40 24" />
                <path d="M10 31 L42 31" />
                <path d="M11 38 L41 38" />
                {/* Veggies peeking out */}
                <path d="M16 24 C16 18 23 18 23 24" />
                <path d="M26 24 C26 16 35 16 35 24" />
              </g>

              {/* 4. Wooden Chair (Mid-Left) */}
              <g transform="translate(18, 108)">
                <path d="M10 6 L10 30 L34 30 L34 48" />
                <path d="M10 30 L10 48" />
                <path d="M16 30 L16 46" />
                <path d="M28 30 L28 46" />
                <path d="M10 8 L28 8 L28 30" />
                <path d="M10 18 L28 18" />
              </g>

              {/* 5. Study Desk with Drawer (Center) */}
              <g transform="translate(96, 104)">
                <rect x="4" y="14" width="54" height="6" rx="1" />
                <path d="M8 20 L8 46" />
                <path d="M54 20 L54 46" />
                <rect x="32" y="20" width="20" height="14" />
                <path d="M40 27 L44 27" />
              </g>

              {/* 6. Delivery Van / Truck (Mid-Right) */}
              <g transform="translate(194, 106)">
                <path d="M4 14 L34 14 L34 36 L4 36 Z" />
                <path d="M34 20 L46 20 L52 28 L52 36 L34 36 Z" />
                <circle cx="14" cy="38" r="4.5" />
                <circle cx="42" cy="38" r="4.5" />
                <path d="M38 23 L45 23 L48 28 L38 28 Z" />
              </g>

              {/* 7. Shopping Bag with Handles (Bottom-Left) */}
              <g transform="translate(26, 198)">
                <path d="M8 16 L38 16 L35 48 L11 48 Z" />
                <path d="M16 16 C16 6 30 6 30 16" />
                <path d="M17 28 L29 28" />
              </g>

              {/* 8. Open Sprouting Parcel Box 2 (Bottom-Center) */}
              <g transform="translate(112, 192)">
                <path d="M8 22 L24 14 L40 22 L40 42 L24 50 L8 42 Z" />
                <path d="M8 22 L24 30 L40 22" />
                <path d="M24 30 L24 50" />
                <path d="M24 17 L24 4" />
                <path d="M24 10 C17 10 15 4 21 3 C24 3 24 7 24 10 Z" />
                <path d="M24 8 C31 8 33 2 27 1 C24 1 24 5 24 8 Z" />
              </g>

              {/* 9. Compact Local Delivery Car & Price Tag (Bottom-Right) */}
              <g transform="translate(196, 196)">
                <path d="M6 26 L12 16 L34 16 L42 26 L48 28 L48 36 L4 36 L4 28 Z" />
                <circle cx="14" cy="38" r="4.2" />
                <circle cx="38" cy="38" r="4.2" />
                <path d="M15 19 L31 19 L36 26 L11 26 Z" />
              </g>
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#resellx-whatsapp-doodle-tile)" />
      </svg>
    </div>
  );
};
