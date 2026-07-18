import React from 'react';

type LogoProps = {
  size?: number;
  className?: string;
};

const Logo: React.FC<LogoProps> = ({ size = 72, className = '' }) => (
  <div className={`inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="NetMonitor"
    >
      <defs>
        <linearGradient id="nmRingGradient" x1="64" y1="0" x2="64" y2="128">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="nmIconGradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <filter id="logoShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#000000" floodOpacity="0.18" />
        </filter>
      </defs>

      <circle
        cx="64"
        cy="64"
        r="54"
        stroke="url(#nmRingGradient)"
        strokeWidth="12"
        fill="none"
        filter="url(#logoShadow)"
      />

      <path
        d="M40 88 L64 28 L88 88 Z"
        fill="url(#nmIconGradient)"
        stroke="url(#nmIconGradient)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="64" cy="76" r="8" fill="white" opacity="0.9" />
      <circle cx="64" cy="76" r="3" fill="url(#nmRingGradient)" />
      <path d="M64 48 L64 68" stroke="white" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      <path d="M52 62 L64 56 L76 62" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />
    </svg>
  </div>
);

export default Logo;
