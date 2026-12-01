import React, { useId } from 'react';

interface BrandLogoProps {
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'w-7 h-7' }) => {
  const id = useId();
  const bgId = `ak-bg-${id}`;
  const rimId = `ak-rim-${id}`;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={`${className} shrink-0`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#262626" />
          <stop offset="100%" stopColor="#090909" />
        </linearGradient>
        <linearGradient id={rimId} x1="16" y1="0.5" x2="16" y2="31.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4A4A4A" />
          <stop offset="100%" stopColor="#1E1E1E" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="8"
        fill={`url(#${bgId})`}
        stroke={`url(#${rimId})`}
        strokeWidth="1"
      />
      <path
        d="M23.8 13.47A8.2 8.2 0 1 1 18.53 8.2"
        stroke="#FFFFFF"
        strokeOpacity="0.88"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M12.2 16.3L15.1 19.2L19.9 13.1"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="21.9" cy="10.1" r="2.2" fill="#22C55E" />
    </svg>
  );
};
