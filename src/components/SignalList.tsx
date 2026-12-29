import { useApp } from '../app-context';
import { EVENT_KIND, moodOf, pctClass, tradeHref } from '../lib/view';
import type { AgentEvent } from '../types/trading';
import { formatAgo, formatPrice, formatSignedPct } from '../utils/format';
import { CoinLogo } from './coin-bits';

/** What the agent did, newest first, with how the price moved since. */
export function SignalList({ events, compact = false }: { events: AgentEvent[]; compact?: boolean }) {
  const { byMint } = useApp();
  return (
    <ol className="divide-y divide-line">
      {events.map((e) => {
        const k = EVENT_KIND[e.kind];
        const token = e.mint ? byMint.get(e.mint) : undefined;
        const since = token && e.price ? (token.priceUsd / e.price - 1) * 100 : null;
        return (
          <li key={e.id} className="signal">
            {!compact &&
              (token ? (
                <CoinLogo symbol={token.symbol} src={token.imageUrl} size={38} mood={moodOf(token)} />
              ) : (
                <span className="logo text-ink-3" style={{ width: 38, height: 38 }} aria-hidden="true">
                  •
                </span>
              ))}
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2">
                <span className={`tag ${k.cls}`}>{k.word}</span>
                {token && !compact && (
                  <a href={tradeHref(token.symbol)} className="card-link font-semibold">
                    {token.symbol}
                  </a>
                )}
                <time dateTime={new Date(e.t).toISOString()} title={new Date(e.t).toLocaleString()} className="num text-[13px] text-ink-3">
                  {formatAgo(e.t)}
                </time>
              </p>
              <p className="mt-1 text-[14px] leading-snug text-ink-2">{e.text}</p>
            </div>
            {since !== null && e.price && (
              <p className="num shrink-0 text-right text-[13px] text-ink-3">
                <span className="block">at {formatPrice(e.price)}</span>
                <span className={`block font-semibold ${pctClass(since)}`}>{formatSignedPct(since)} since</span>
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
