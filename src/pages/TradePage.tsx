import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useApp } from '../app-context';
import { BuyPanel } from '../components/BuyPanel';
import { CoinLogo } from '../components/coin-bits';
import { ProAutoChart } from '../components/ProAutoChart';
import { ScoreBreakdown } from '../components/ScoreBreakdown';
import { SignalList } from '../components/SignalList';
import { TradesTable } from '../components/TradesTable';
import { MOOD_TEXT, moodOf, pctClass, statusWord, tradeHref } from '../lib/view';
import type { TokenSnapshot } from '../types/trading';
import { formatCompactUsd, formatPrice, formatSignedPct } from '../utils/format';

function CopyMint({ mint }: { mint: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard?.writeText(mint).then(() => setCopied(true), () => {})}
      aria-label={copied ? 'Address copied' : 'Copy the coin address'}
      className="num inline-flex cursor-pointer items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink"
    >
      {mint.slice(0, 4)}…{mint.slice(-4)}
      {copied ? <Check className="h-3.5 w-3.5 text-up" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
    </button>
  );
}

function TokenHeader({ token: t }: { token: TokenSnapshot }) {
  const pct = (v: number) => <span className={pctClass(v)}>{formatSignedPct(v)}</span>;
  return (
    <header className="flex flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3">
      <div className="flex items-center gap-3">
        <CoinLogo symbol={t.symbol} src={t.imageUrl} size={44} mood={moodOf(t)} />
        <div>
          <h1 className="text-[1.2rem]! leading-tight">
            {t.symbol} <span className="text-[14px] font-normal tracking-normal text-ink-3">{t.name}</span>
          </h1>
          <CopyMint mint={t.mint} />
        </div>
      </div>
      <p className="num text-[1.6rem] leading-none font-semibold tracking-[-0.02em]">{formatPrice(t.priceUsd)}</p>
      <dl className="stats stats-inline">
        {(
          [
            ['5m', pct(t.priceChange5m)],
            ['1h', pct(t.priceChange1h)],
            ['24h', pct(t.priceChange24h)],
            ['Market cap', formatCompactUsd(t.fdvUsd)],
            ['Liquidity', formatCompactUsd(t.liquidityUsd)],
            ['Volume 24h', formatCompactUsd(t.volume24hUsd)],
          ] as const
        ).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

function CoinPicker({ current }: { current: string }) {
  const { market, portfolio } = useApp();
  return (
    <nav aria-label="Switch coin" className="picker panel">
      <ul role="list">
        {market.tokens.map((t) => {
          const mood = moodOf(t);
          return (
            <li key={t.mint}>
              <a href={tradeHref(t.symbol)} aria-current={t.mint === current ? 'true' : undefined}>
                <CoinLogo symbol={t.symbol} src={t.imageUrl} size={34} mood={mood} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{t.symbol}</span>
                  <span className={`num block text-[12.5px] whitespace-nowrap ${MOOD_TEXT[mood]}`}>
                    {statusWord(t, portfolio.confidenceThresholdPct)} {t.verdict.winProbability}%
                  </span>
                </span>
                <span className="picker-price num text-right text-[13px]">
                  {formatPrice(t.priceUsd)}
                  <span className={`block text-[12.5px] ${pctClass(t.priceChange5m)}`}>{formatSignedPct(t.priceChange5m)}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const TABS = ['Safety checks', 'Trades', 'Signals'] as const;

export function TradePage({ token }: { token: TokenSnapshot }) {
  const { market, portfolio, held, scheme } = useApp();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Safety checks');
  const trades = market.trades.filter((t) => t.mint === token.mint);
  const events = market.events.filter((e) => e.mint === token.mint);
  const count = { 'Safety checks': null, Trades: trades.length, Signals: events.length };

  return (
    <div className="trade">
      <CoinPicker current={token.mint} />

      <div className="trade-main">
        <div className="panel trade-chart">
          <TokenHeader token={token} />
          <ProAutoChart token={token} activeTrade={held.get(token.mint)?.[0] ?? null} scheme={scheme} />
        </div>

        <section aria-label={`More about ${token.symbol}`} className="panel trade-more">
          <div role="group" aria-label="Details" className="tabs">
            {TABS.map((t) => (
              <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>
                {t}
                {count[t] !== null && <span className="num text-ink-3"> {count[t]}</span>}
              </button>
            ))}
          </div>
          {tab === 'Safety checks' && <ScoreBreakdown token={token} gate={portfolio.confidenceThresholdPct} />}
          {tab === 'Trades' &&
            (trades.length ? <TradesTable trades={trades} caption={`Your ${token.symbol} trades`} kind="mixed" /> : <p className="p-4 text-ink-3">No {token.symbol} trades yet.</p>)}
          {tab === 'Signals' &&
            (events.length ? <SignalList events={events} compact /> : <p className="p-4 text-ink-3">The agent has not said anything about {token.symbol} yet.</p>)}
        </section>
      </div>

      <aside aria-label="Buy and sell" className="panel trade-side">
        <BuyPanel token={token} />
      </aside>
    </div>
  );
}
