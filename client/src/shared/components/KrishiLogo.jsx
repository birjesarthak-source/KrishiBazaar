import React from 'react';

/**
 * Original KrishiBazaar brand mark:
 * Combines terraced Indian agricultural furrows (deep forest), a rising harvest
 * sun (burnished gold), and a direct exchange diamond node (earthy terracotta)
 * symbolizing transparent farmer-to-customer trade.
 */
export function KrishiMark({ className = 'w-9 h-9', variant = 'default' }) {
  const isLight = variant === 'light';
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="11"
        fill={isLight ? '#FAF7F1' : '#143628'}
        stroke={isLight ? 'rgba(255,255,255,0.2)' : '#1E4D38'}
        strokeWidth="1"
      />
      {/* Harvest horizon sun */}
      <circle cx="20" cy="14" r="5" fill="#D49A3A" />
      {/* Direct exchange node */}
      <path d="M20 8.5L22.2 10.7L20 12.9L17.8 10.7L20 8.5Z" fill="#C45D3E" />
      {/* Stylized terraced furrow arcs representing crop rows & marketplace exchange */}
      <path
        d="M8.5 22.5C12.2 19.2 16 18.2 20 18.2C24 18.2 27.8 19.2 31.5 22.5"
        stroke={isLight ? '#143628' : '#FAF7F1'}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M10.5 27C13.6 24.4 16.8 23.6 20 23.6C23.2 23.6 26.4 24.4 29.5 27"
        stroke={isLight ? '#2B6B4F' : '#A9C2AE'}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M13.5 31C15.6 29.4 17.8 28.8 20 28.8C22.2 28.8 24.4 29.4 26.5 31"
        stroke="#D49A3A"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function KrishiLogo({ variant = 'dark', showTagline = true, size = 'md' }) {
  const isLight = variant === 'light';
  const markSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-10 h-10';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-[21px]';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <KrishiMark className={markSize} variant={isLight ? 'light' : 'default'} />
      <div className="leading-none">
        <span
          className={`font-display ${textSize} font-bold tracking-tight block ${
            isLight ? 'text-ivory' : 'text-charcoal'
          }`}
        >
          Krishi<span className={isLight ? 'text-gold-300' : 'text-terracotta-600'}>Bazaar</span>
        </span>
        {showTagline && (
          <span
            className={`text-[10px] font-semibold uppercase tracking-[0.14em] block mt-1 ${
              isLight ? 'text-sage-200' : 'text-sage-600'
            }`}
          >
            Direct Farm Trade
          </span>
        )}
      </div>
    </div>
  );
}
