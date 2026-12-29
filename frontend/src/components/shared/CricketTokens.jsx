import React from 'react';

export const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/**
 * Lightweight inline SVG cricket jersey token.
 * Zero external image requests; crafted short-sleeve silhouette with collar,
 * shoulder seams, sleeve cuffs, subtle fabric shading, and crisp initials.
 */
export const JerseyIcon = ({ team, initials, size = 'md', className = '' }) => {
  const isIND = team === 'IND';
  const isSL = team === 'SL';

  const bodyFill = isIND ? '#2563EB' : isSL ? '#F5C542' : '#334155';
  const bodyShade = isIND ? '#1D4ED8' : isSL ? '#D99B16' : '#1E293B';
  const sideShade = isIND ? '#1E40AF' : isSL ? '#B47B09' : '#0F172A';
  const collarFill = isIND ? '#172554' : isSL ? '#1746A2' : '#0F172A';
  const trimColor = isIND ? '#FF9933' : isSL ? '#1746A2' : '#94A3B8';
  const highlightColor = isIND ? 'rgba(147, 197, 253, 0.24)' : isSL ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.14)';
  const textColor = isSL ? '#0A1419' : '#FFFFFF';

  const dims =
    size === 'row' || size === 'lg'
      ? 'w-12 h-11 sm:w-14 sm:h-12'
      : size === 'pitch'
        ? 'w-[42px] h-10 sm:w-12 sm:h-11'
        : size === 'sm'
          ? 'w-8 h-7'
          : 'w-10 h-9 sm:w-11 sm:h-10';

  return (
    <svg
      viewBox="0 0 56 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${dims} ${className}`}
      aria-hidden="true"
    >
      {/* Main short-sleeve cricket shirt silhouette */}
      <path
        d="M17.5 4.5 L9.5 8.5 L2.5 18.5 L10 23.5 L13.5 18.5 L13.5 43 C13.5 44.4 14.6 45.5 16 45.5 L40 45.5 C41.4 45.5 42.5 44.4 42.5 43 L42.5 18.5 L46 23.5 L53.5 18.5 L46.5 8.5 L38.5 4.5 L33.5 4.5 C32.3 7.6 30.3 9.2 28 9.2 C25.7 9.2 23.7 7.6 22.5 4.5 Z"
        fill={bodyFill}
        stroke="rgba(10, 20, 25, 0.7)"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Lower torso shading for fabric depth */}
      <path
        d="M14.2 27.5 L41.8 27.5 L41.8 43 C41.8 43.9 41 44.8 40 44.8 L16 44.8 C15 44.8 14.2 43.9 14.2 43 Z"
        fill={bodyShade}
        opacity="0.65"
      />
      {/* Subtle side-panel athletic contour */}
      <path d="M14.2 19.5 L17.2 21.5 L17.2 44.8 L15.5 44.8 C14.7 44.8 14.2 44.1 14.2 43.2 Z" fill={sideShade} opacity="0.45" />
      <path d="M41.8 19.5 L38.8 21.5 L38.8 44.8 L40.5 44.8 C41.3 44.8 41.8 44.1 41.8 43.2 Z" fill={sideShade} opacity="0.45" />
      {/* Subtle upper-chest fabric highlight */}
      <path
        d="M18.5 11.5 C22 14.5 34 14.5 37.5 11.5 L36.5 18.5 C32.5 19.8 23.5 19.8 19.5 18.5 Z"
        fill={highlightColor}
      />
      {/* Shoulder seams & athletic piping */}
      <path d="M10.2 9.2 L16.2 14.2 L15.6 15.8 L9.2 10.6 Z" fill={trimColor} opacity="0.92" />
      <path d="M45.8 9.2 L39.8 14.2 L40.4 15.8 L46.8 10.6 Z" fill={trimColor} opacity="0.92" />
      {/* Sleeve cuff detailing */}
      <path d="M3.3 17.6 L10.6 22.3 L9.7 23.6 L2.4 18.8 Z" fill={trimColor} />
      <path d="M52.7 17.6 L45.4 22.3 L46.3 23.6 L53.6 18.8 Z" fill={trimColor} />
      {/* Structured cricket collar & placket */}
      <path
        d="M22 4.5 C23.3 8 25.4 9.7 28 9.7 C30.6 9.7 32.7 8 34 4.5 L32 4.5 C31 6.8 29.6 8 28 8 C26.4 8 25 6.8 24 4.5 Z"
        fill={trimColor}
      />
      <path
        d="M22.5 4.5 C23.7 7.6 25.7 9.2 28 9.2 C30.3 9.2 32.3 7.6 33.5 4.5 L28 12.6 Z"
        fill={collarFill}
      />
      <line x1="28" y1="12.2" x2="28" y2="16.5" stroke={collarFill} strokeWidth="1.6" strokeLinecap="round" />
      {/* Crisp chest initials */}
      {initials && (
        <text
          x="28"
          y="31.5"
          textAnchor="middle"
          fill={textColor}
          fontSize="14.5"
          fontWeight="800"
          fontFamily="Outfit, system-ui, sans-serif"
          letterSpacing="-0.4"
        >
          {initials}
        </text>
      )}
    </svg>
  );
};

/**
 * Lightweight crisp inline SVG national flags (zero network requests).
 */
export const CountryFlag = ({ code, className = 'w-6 h-4' }) => {
  if (code === 'IND') {
    return (
      <svg
        viewBox="0 0 24 16"
        className={`rounded-[2px] border border-white/20 shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="5.33" fill="#FF9933" />
        <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
        <rect y="10.67" width="24" height="5.33" fill="#138808" />
        <circle cx="12" cy="8" r="2" fill="none" stroke="#000080" strokeWidth="0.7" />
        <circle cx="12" cy="8" r="0.6" fill="#000080" />
      </svg>
    );
  }
  if (code === 'SL') {
    return (
      <svg
        viewBox="0 0 24 16"
        className={`rounded-[2px] border border-white/20 shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#FFBE29" />
        <rect x="1.5" y="1.5" width="3.5" height="13" fill="#00534E" />
        <rect x="5.5" y="1.5" width="3.5" height="13" fill="#EB7400" />
        <rect x="10" y="1.5" width="12.5" height="13" fill="#8D153A" />
        <circle cx="16.25" cy="8" r="2.6" fill="#FFBE29" opacity="0.9" />
      </svg>
    );
  }
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[2px] bg-[#20343A] text-[8px] font-bold text-[#F3F4EC] ${className}`}
      aria-hidden="true"
    >
      {code || 'TM'}
    </span>
  );
};
