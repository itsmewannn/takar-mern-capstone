import React, { useState } from 'react';

// Deteksi otomatis saat build/dev jika file /public/takar-mascot.png disediakan tanpa memicu error 404 di console
const customMascotAssets = import.meta.glob('/public/takar-mascot.png', { eager: true });
const hasCustomMascotPng = Object.keys(customMascotAssets).length > 0;

export default function TakarMascot({
  size = 56,
  variant = 'badge', // 'badge' | 'mint-halo' | 'plain'
  mood = 'happy', // 'happy' | 'focused'
  customSrc = hasCustomMascotPng ? '/takar-mascot.png' : null,
}) {
  const uid = React.useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);

  const svgSize = variant === 'plain' ? size : Math.round(size * 0.76);

  const mascotGraphic =
    customSrc && !imgFailed ? (
      <img
        src={customSrc}
        alt="Maskot TAKAR"
        width={svgSize}
        height={svgSize}
        onError={() => setImgFailed(true)}
        style={{ width: svgSize, height: svgSize, objectFit: 'contain', display: 'block' }}
      />
    ) : (
      <svg
        width={svgSize}
        height={svgSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Maskot TAKAR"
        style={{ display: 'block', flexShrink: 0 }}
      >
        <defs>
          <radialGradient id={`takar-body-${uid}`} cx="36%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#FFF07C" />
            <stop offset="52%" stopColor="#FFD43B" />
            <stop offset="100%" stopColor="#F59E0B" />
          </radialGradient>
          <linearGradient id={`takar-visor-${uid}`} x1="14" y1="24" x2="50" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#090D16" />
          </linearGradient>
          <linearGradient id={`takar-leaf-${uid}`} x1="31" y1="6" x2="46" y2="15" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
        </defs>

        {/* Soft Ground Shadow */}
        <ellipse cx="32" cy="57" rx="15" ry="3" fill="rgba(15, 23, 42, 0.08)" />

        {/* Stem */}
        <path
          d="M31.5 16C31.5 12.5 32.8 9.8 35 8"
          stroke="#15803D"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Green Leaf on Top */}
        <path
          d="M33.2 12.2C36.2 7.4 43.2 6.8 46.8 9.6C44.2 14.2 38.2 15.6 33.2 12.2Z"
          fill={`url(#takar-leaf-${uid})`}
        />

        {/* Round Citrus Body */}
        <circle cx="32" cy="35" r="20" fill={`url(#takar-body-${uid})`} />

        {/* Glossy Forehead Highlight */}
        <ellipse
          cx="24.5"
          cy="22.5"
          rx="6.2"
          ry="3.1"
          transform="rotate(-22 24.5 22.5)"
          fill="rgba(255, 255, 255, 0.55)"
        />

        {/* Side Strap Hints */}
        <rect x="10.5" y="29.5" width="4" height="5" rx="2" fill="#0F172A" />
        <rect x="49.5" y="29.5" width="4" height="5" rx="2" fill="#0F172A" />

        {/* Modern Black Visor Goggles */}
        <rect
          x="13.5"
          y="25"
          width="37"
          height="14.5"
          rx="7.25"
          fill={`url(#takar-visor-${uid})`}
          stroke="#334155"
          strokeWidth="1"
        />

        {/* Subtle Glass Reflection on Visor */}
        <path
          d="M18 27.5H31"
          stroke="rgba(255, 255, 255, 0.22)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Glowing Cyan/Emerald Visor Eyes */}
        {mood === 'focused' ? (
          <>
            <path
              d="M21 32.8C22.4 31.4 24.8 31.4 26.2 32.8"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M37.8 32.8C39.2 31.4 41.6 31.4 43 32.8"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <rect x="21" y="30" width="5.2" height="4.8" rx="2.4" fill="#34D399" />
            <rect x="37.8" y="30" width="5.2" height="4.8" rx="2.4" fill="#22D3EE" />
          </>
        )}

        {/* Warm Cheek Blush */}
        <ellipse cx="18.5" cy="42.5" rx="3.2" ry="1.8" fill="#F97316" fillOpacity="0.32" />
        <ellipse cx="45.5" cy="42.5" rx="3.2" ry="1.8" fill="#F97316" fillOpacity="0.32" />

        {/* Cute Smile */}
        {mood === 'focused' ? (
          <path
            d="M29.2 44.8C30.8 43.9 33.2 43.9 34.8 44.8"
            stroke="#78350F"
            strokeWidth="2"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M28.5 43.5C30.1 45.7 33.9 45.7 35.5 43.5"
            stroke="#78350F"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        )}
      </svg>
    );

  if (variant === 'plain') {
    return mascotGraphic;
  }

  if (variant === 'mint-halo') {
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: 'radial-gradient(circle at 50% 35%, #FFFFFF 35%, #D1FAE5 100%)',
          border: '3px solid #FFFFFF',
          boxShadow: '0 8px 22px rgba(16, 185, 129, 0.16), 0 2px 6px rgba(15, 23, 42, 0.05)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {mascotGraphic}
      </div>
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {mascotGraphic}
    </div>
  );
}
