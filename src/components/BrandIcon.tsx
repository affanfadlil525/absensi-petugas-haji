import React from 'react';

interface BrandIconProps {
  className?: string;
}

export const BrandIcon: React.FC<BrandIconProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="brandHajiBg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7c592a" />
          <stop offset="55%" stopColor="#6b4c23" />
          <stop offset="100%" stopColor="#483113" />
        </linearGradient>
        <linearGradient id="brandHajiGold" x1="16" y1="10" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ebd9ad" />
          <stop offset="50%" stopColor="#c9a558" />
          <stop offset="100%" stopColor="#a88339" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#brandHajiBg)" />
      <rect
        x="4.5"
        y="4.5"
        width="55"
        height="55"
        rx="12.5"
        stroke="url(#brandHajiGold)"
        strokeOpacity="0.65"
        strokeWidth="2"
      />
      <path
        d="M17 48V29.5C17 21.5 23.5 14.2 32 11C40.5 14.2 47 21.5 47 29.5V48"
        stroke="url(#brandHajiGold)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 48H50"
        stroke="url(#brandHajiGold)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M24 34.5L29.8 40.2L41.5 27.5"
        stroke="#faf6ee"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
