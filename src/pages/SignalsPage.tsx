import { useState } from 'react';
import { useApp } from '../app-context';
import { CoinLogo, QuickBuy } from '../components/coin-bits';
import { SignalList } from '../components/SignalList';
import { EVENT_KIND, moodOf, tradeHref, type SignalGroup } from '../lib/view';

const FILTERS: { id: 'all' | SignalGroup; label: string }[] = [
  { id: 'all', label: 'All coins' },
  { id: 'signal', label: 'Signals' },
  { id: 'trade', label: 'Trades' },
  { id: 'block', label: 'Blocked' },
  { id: 'system', label: 'System' },
];

export function SignalsPage() {
  const { market, portfolio } = useApp();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');
  // routine price refreshes and settings are not about a coin, so they only show under System
  const events = market.events.filter((e) => (filter === 'all' ? e.mint !== null : EVENT_KIND[e.kind].group === filter));
  const live = market.tokens.filter((t) => moodOf(t) === 'buy').sort((a, b) => b.verdict.winProbability - a.verdict.winProbability);

  return (
    <div className="page">
      <div className="page-head">
        <h1>Signals</h1>
        <div role="group" aria-label="Show" className="seg">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="with-aside">
        <section aria-label="Signal feed" className="panel">
          {events.length ? <SignalList events={events} /> : <p className="p-5 text-ink-3">Nothing here yet. New entries appear on their own.</p>}
        </section>

        <aside aria-labelledby="live-heading" className="panel p-4">
          <h2 id="live-heading">Buy signals right now</h2>
          <p className="mt-1 text-[13px] text-ink-3">Coins above the {portfolio.confidenceThresholdPct}% gate that pass every rule.</p>
          <ul role="list" className="mt-3 divide-y divide-line">
            {live.map((t) => (
              <li key={t.mint} className="flex items-center gap-3 py-3">
                <a href={tradeHref(t.symbol)} className="flex min-w-0 flex-1 items-center gap-3">
                  <CoinLogo symbol={t.symbol} src={t.imageUrl} size={38} mood="buy" />
                  <span>
                    <span className="block font-semibold">{t.symbol}</span>
                    <span className="num block text-[13px] text-gold-text">{t.verdict.winProbability}% sure</span>
                  </span>
                </a>
                <QuickBuy token={t} />
              </li>
            ))}
            {live.length === 0 && <li className="py-3 text-ink-3">None. The agent is waiting for a better setup.</li>}
          </ul>
        </aside>
      </div>
    </div>
  );
}
