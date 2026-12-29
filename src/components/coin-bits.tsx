import { memo, useState } from 'react';
import { Zap } from 'lucide-react';
import { useApp } from '../app-context';
import { moodOf, usd, type Mood } from '../lib/view';
import type { TokenSnapshot } from '../types/trading';

/** The coin's real logo, ringed by the agent's verdict. Falls back to its initial when the image cannot load. */
export const CoinLogo = memo(function CoinLogo({
  symbol,
  src,
  size = 40,
  mood,
}: {
  symbol: string;
  src?: string | null;
  size?: number;
  mood?: Mood;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span className="logo" data-mood={mood} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">
      {src && failed !== src ? (
        <img src={src} alt="" width={size} height={size} decoding="async" onError={() => setFailed(src)} />
      ) : (
        symbol.slice(0, 1)
      )}
    </span>
  );
});

export function Spark({ prices, className = '' }: { prices: number[]; className?: string }) {
  if (prices.length < 2) return null;
  const w = 100;
  const h = 32;
  const min = Math.min(...prices);
  const span = Math.max(...prices) - min || min * 0.01 || 1;
  const line = prices
    .map((p, i) => `${i ? 'L' : 'M'}${((i / (prices.length - 1)) * w).toFixed(1)} ${(h - 2 - ((p - min) / span) * (h - 4)).toFixed(1)}`)
    .join('');
  const up = prices[prices.length - 1] >= prices[0];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={`${up ? 'text-up' : 'text-down'} ${className}`} aria-hidden="true">
      <path d={`${line}L${w} ${h}L0 ${h}Z`} fill="currentColor" fillOpacity="0.1" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** The agent's confidence, with a tick where the buy gate sits. */
export function ScoreMeter({ token, gate }: { token: TokenSnapshot; gate: number }) {
  return (
    <span className="meter" data-mood={moodOf(token)} aria-hidden="true">
      <i style={{ transform: `scaleX(${token.verdict.winProbability / 100})` }} />
      <b style={{ left: `${gate}%` }} />
    </span>
  );
}

/** Share of buys against sells over the last five minutes. */
export function FlowBar({ buys, sells }: { buys: number; sells: number }) {
  const total = buys + sells;
  return (
    <span className="flow" data-empty={total === 0 || undefined} aria-hidden="true">
      <i style={{ width: `${total ? (buys / total) * 100 : 0}%` }} />
    </span>
  );
}

export function QuickBuy({ token }: { token: TokenSnapshot }) {
  const { buy, buyAmount, busy } = useApp();
  const mood = moodOf(token);
  if (mood === 'blocked') return <span className="text-[13px] font-semibold text-down">Can’t buy</span>;
  return (
    <button
      type="button"
      disabled={busy === token.mint}
      onClick={() => buy(token)}
      aria-label={`Buy ${usd(buyAmount)} of ${token.symbol}`}
      className={`btn btn-sm relative z-10 ${mood === 'buy' ? 'btn-buy' : 'btn-buy-quiet'}`}
    >
      <Zap className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
      {usd(buyAmount)}
    </button>
  );
}
