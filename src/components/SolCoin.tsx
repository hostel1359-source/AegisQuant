import { useId, type CSSProperties } from 'react';

function Face({ gradient }: { gradient: string }) {
  return (
    <svg viewBox="0 0 40 40">
      <defs>
        <linearGradient id={gradient} x1="8" y1="34" x2="32" y2="6" gradientUnits="userSpaceOnUse">
          <stop stopColor="#9945ff" />
          <stop offset="0.5" stopColor="#5b8def" />
          <stop offset="1" stopColor="#14f195" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="18.6" fill="#101016" stroke={`url(#${gradient})`} strokeWidth="2.8" />
      <g fill={`url(#${gradient})`}>
        <path d="M14.3 11.6h16l-4.1 4.2h-16z" />
        <path d="M9.9 17.9h16l4.1 4.2h-16z" />
        <path d="M14.3 24.2h16l-4.1 4.2h-16z" />
      </g>
    </svg>
  );
}

const EDGE = [-2, -1, 0, 1, 2];

/** A slowly turning Solana coin. Flat CSS layers, so only the graphics card moves them; decorative. */
export function SolCoin({ size }: { size: number }) {
  const id = useId();
  return (
    <span className="solcoin" style={{ '--coin': `${size}px` } as CSSProperties} aria-hidden="true">
      <span className="solcoin-turn">
        {EDGE.map((z) => (
          <i key={z} style={{ '--z': z } as CSSProperties} />
        ))}
        <span className="solcoin-face">
          <Face gradient={`${id}a`} />
        </span>
        <span className="solcoin-face solcoin-back">
          <Face gradient={`${id}b`} />
        </span>
      </span>
    </span>
  );
}
