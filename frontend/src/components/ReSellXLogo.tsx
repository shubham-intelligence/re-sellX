import React, { useEffect, useState } from 'react';

interface ReSellXLogoProps {
  size?: 'navbar' | 'auth';
  onClick?: () => void;
}

let cachedLightLogoDataUrl: string | null = null;
let cachedDarkLogoDataUrl: string | null = null;

/**
 * Strips the light rectangular background from /assets/aistudio/resell_logo_8a8873f2.webp
 * so the ReSellX 3D Box & Leaf logo blends with 100% transparency in both Day Mode and Dark Mode
 * (and in Dark Mode brightens the dark-navy "ReSellX" wordmark so it is crisp against the dark header).
 */
function processLogoTransparency(img: HTMLImageElement, isDark: boolean): string {
  const canvas = document.createElement('canvas');
  const w = img.naturalWidth || 800;
  const h = img.naturalHeight || 450;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '/assets/aistudio/resell_logo_8a8873f2.webp';

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const chroma = maxC - minC;
    const brightness = (r + g + b) / 3;

    // Background and dark-navy wordmark pixels (whereas the 3D golden box is warm r > b and leaves are green g > b)
    const isWarmBoxOrGreenLeaf = r > b + 28 || g > b + 18;
    if (!isWarmBoxOrGreenLeaf) {
      const ink = Math.max(0, Math.min(1, (215 - brightness) / 110));
      if (ink <= 0.03) {
        data[i + 3] = 0;
      } else {
        data[i + 3] = Math.round(255 * Math.min(1, ink * 1.25));
        if (isDark) {
          data[i] = 248;
          data[i + 1] = 250;
          data[i + 2] = 252;
        } else {
          data[i] = 14;
          data[i + 1] = 52;
          data[i + 2] = 74;
        }
      }
      continue;
    }

    // For slightly tinted light background pixels near the box/leaves
    if (brightness > 218 && chroma < 65) {
      const fade = Math.max(0, Math.min(1, (238 - brightness) / 20));
      data[i + 3] = Math.round(data[i + 3] * fade);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

export const ReSellXLogo: React.FC<ReSellXLogoProps> = ({ size = 'navbar', onClick }) => {
  const isAuth = size === 'auth';
  const [lightSrc, setLightSrc] = useState<string>(
    cachedLightLogoDataUrl || '/assets/aistudio/resell_logo_8a8873f2.webp'
  );
  const [darkSrc, setDarkSrc] = useState<string>(
    cachedDarkLogoDataUrl || '/assets/aistudio/resell_logo_8a8873f2.webp'
  );

  useEffect(() => {
    if (cachedLightLogoDataUrl && cachedDarkLogoDataUrl) {
      setLightSrc(cachedLightLogoDataUrl);
      setDarkSrc(cachedDarkLogoDataUrl);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        cachedLightLogoDataUrl = processLogoTransparency(img, false);
        cachedDarkLogoDataUrl = processLogoTransparency(img, true);
        setLightSrc(cachedLightLogoDataUrl);
        setDarkSrc(cachedDarkLogoDataUrl);
      } catch {
        // Fallback to direct asset if canvas fails
      }
    };
    img.src = '/assets/aistudio/resell_logo_8a8873f2.webp';
  }, []);

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      aria-label="ReSellX Surplus & Resale Marketplace"
      className={`inline-flex items-center select-none shrink-0 bg-transparent ${
        onClick ? 'cursor-pointer' : ''
      } ${isAuth ? 'h-[68px]' : 'h-[40px]'}`}
    >
      <div
        className={`relative overflow-hidden flex items-center justify-center bg-transparent ${
          isAuth ? 'h-[68px] w-[248px]' : 'h-[40px] w-[148px]'
        }`}
      >
        {/* Day Mode Logo (transparent background) */}
        <img
          src={lightSrc}
          alt="ReSellX — Surplus & Resale"
          className={`dark:hidden max-w-none object-cover ${
            isAuth ? 'h-[122px] w-[305px]' : 'h-[72px] w-[180px]'
          }`}
        />
        {/* Dark Mode Logo (transparent background, zero white rectangular box) */}
        <img
          src={darkSrc}
          alt="ReSellX — Surplus & Resale"
          className={`hidden dark:block max-w-none object-cover ${
            isAuth ? 'h-[122px] w-[305px]' : 'h-[72px] w-[180px]'
          }`}
        />
      </div>
    </div>
  );
};

/**
 * Animated ReSellX 3D Golden Box & Sprouting Green Leaves Buffering Loader.
 * Renders ONLY the animated 3D Golden Box & Sprouting Green Leaves icon (no text or generic spinners).
 */
export const ReSellXBoxLeafLoader: React.FC = () => {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="flex items-center justify-center py-6 select-none"
    >
      <div className="relative w-14 h-14 flex items-center justify-center animate-bounce">
        <svg
          viewBox="0 0 120 120"
          className="w-14 h-14 drop-shadow-md"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="rsxBoxLeft" x1="20" y1="54" x2="60" y2="106" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
            <linearGradient id="rsxBoxRight" x1="60" y1="54" x2="100" y2="106" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D9460F" />
            </linearGradient>
            <linearGradient id="rsxFlap" x1="12" y1="42" x2="108" y2="68" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <linearGradient id="rsxLeafLeft" x1="34" y1="16" x2="62" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A3E635" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <linearGradient id="rsxLeafRight" x1="58" y1="10" x2="94" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          {/* Back Inner Box */}
          <polygon points="60,44 92,56 60,68 28,56" fill="#B45309" />

          {/* Sprouting Green Leaves (Animated Pulse) */}
          <g className="origin-bottom animate-pulse">
            {/* Stem */}
            <path
              d="M60 64 C60 48, 59 38, 62 24"
              stroke="#10B981"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Left Leaf */}
            <path
              d="M59 52 C40 50, 31 35, 34 20 C48 22, 57 34, 59 52 Z"
              fill="url(#rsxLeafLeft)"
            />
            {/* Right Leaf */}
            <path
              d="M60 48 C62 26, 75 14, 92 12 C90 31, 78 44, 60 48 Z"
              fill="url(#rsxLeafRight)"
            />
          </g>

          {/* 3D Golden Box Left Face */}
          <polygon points="28,56 60,68 60,104 28,90" fill="url(#rsxBoxLeft)" />
          {/* 3D Golden Box Right Face */}
          <polygon points="60,68 92,56 92,90 60,104" fill="url(#rsxBoxRight)" />

          {/* Open Box Flaps */}
          <polygon points="28,56 60,68 48,77 16,64" fill="url(#rsxFlap)" />
          <polygon points="60,68 92,56 104,64 72,77" fill="url(#rsxFlap)" />

          {/* Golden Sparkle Star on Right Box Face */}
          <path
            d="M77 77 L79 82 L84 84 L79 86 L77 91 L75 86 L70 84 L75 82 Z"
            fill="#FEF08A"
          />
        </svg>
      </div>
    </div>
  );
};
