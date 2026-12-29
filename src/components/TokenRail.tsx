import type { TokenSnapshot } from '../types/trading';
import { formatPrice, formatSignedPct } from '../utils/format';

interface TokenRailProps {
  tokens: TokenSnapshot[];
  selectedMint: string;
  onSelectToken: (mint: string) => void;
}

function Spark({ prices, up }: { prices: number[]; up: boolean }) {
  if (prices.length < 2) return null;
  const w = 160;
  const h = 40;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const span = max - min || min * 0.01 || 1;
  const pts = prices.map((p, i) => [(i / (prices.length - 1)) * w, h - 3 - ((p - min) / span) * (h - 8)]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={`h-10 w-full ${up ? 'text-up' : 'text-down'}`} aria-hidden="true">
      <path d={`${line} L${w} ${h} L0 ${h}Z`} fill="currentColor" fillOpacity="0.07" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="2.5" fill="currentColor" />
    </svg>
  );
}

export function verdictTag(token: TokenSnapshot) {
  const v = token.verdict;
  if (!v.verified) return { word: 'Blocked', cls: 'bg-down-soft text-down' };
  if (v.decision === 'YES') return { word: `Buy ${v.winProbability}%`, cls: 'bg-up-soft text-up' };
  return { word: `Skip ${v.winProbability}%`, cls: 'bg-sunk text-ink-2' };
}

export function TokenRail({ tokens, selectedMint, onSelectToken }: TokenRailProps) {
  return (
    <section aria-labelledby="rail-heading">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="rail-heading" className="font-display text-lg font-bold tracking-[-0.01em]">
          Scanned tokens
        </h2>
        <p className="text-[13px] text-ink-3">Prices update every 2 seconds. Select a token to open its chart.</p>
      </div>

      <div role="region" aria-label="Scanned tokens, scrolls sideways" tabIndex={0} className="relative -mx-1 overflow-x-auto px-1 pb-2">
        <ul role="list" className="grid grid-flow-col auto-cols-[minmax(156px,1fr)] gap-3">
          {tokens.map((t) => {
            const selected = t.mint === selectedMint;
            const up = t.priceChange5m >= 0;
            const tag = verdictTag(t);
            return (
              <li key={t.mint}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectToken(t.mint)}
                  className={`flex h-full w-full cursor-pointer flex-col gap-2 rounded-panel border bg-panel p-3 text-left transition hover:-translate-y-0.5 active:translate-y-0 ${
                    selected ? 'border-cobalt ring-1 ring-cobalt' : 'border-line hover:border-line-strong'
                  }`}
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-display text-base font-bold">{t.symbol}</span>
                    <span className={`num text-[12px] whitespace-nowrap ${up ? 'text-up' : 'text-down'}`}>
                      <span aria-hidden="true">{up ? '▲' : '▼'}</span> {formatSignedPct(t.priceChange5m)}
                    </span>
                  </span>
                  <Spark prices={t.candles.slice(-24).map((c) => c.close)} up={up} />
                  <span className="num text-sm font-medium text-ink">{formatPrice(t.priceUsd)}</span>
                  <span className={`self-start rounded px-1.5 py-0.5 text-[12px] font-semibold whitespace-nowrap ${tag.cls}`}>{tag.word}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
