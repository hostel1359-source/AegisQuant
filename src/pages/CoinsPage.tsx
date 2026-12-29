import { useState } from 'react';
import { ArrowDown, ArrowUp, Zap } from 'lucide-react';
import { useApp } from '../app-context';
import { CoinLogo, FlowBar, QuickBuy, ScoreMeter, Spark } from '../components/coin-bits';
import { MOOD_TEXT, moodOf, pctClass, statusWord, tradeHref, type Mood } from '../lib/view';
import type { TokenSnapshot } from '../types/trading';
import { formatCompactUsd, formatPrice, formatSignedPct } from '../utils/format';

const COLUMNS: { mood: Mood; title: string; note: string; empty: string }[] = [
  { mood: 'buy', title: 'Buy signals', note: 'The agent would buy these', empty: 'No coin clears every rule right now. The agent checks again every two seconds.' },
  { mood: 'wait', title: 'Watching', note: 'Safe, but not good enough yet', empty: 'Nothing on the watch list.' },
  { mood: 'blocked', title: 'Blocked', note: 'Failed a safety check', empty: 'No coin is failing a safety check.' },
];

const AMOUNTS = [1, 2.5, 5, 10];

function HeldTag({ token }: { token: TokenSnapshot }) {
  const pos = useApp().held.get(token.mint);
  if (!pos) return null;
  const cost = pos.reduce((s, t) => s + t.amountUsd, 0);
  const x = pos.reduce((s, t) => s + t.amountUsd * t.multiple, 0) / cost;
  return <span className={`tag num ${x >= 1 ? 'tag-up' : 'tag-down'}`}>You hold {x.toFixed(2)}x</span>;
}

function CoinCard({ token: t }: { token: TokenSnapshot }) {
  const { portfolio } = useApp();
  const mood = moodOf(t);
  return (
    <article className="coin-card">
      <div className="flex items-start gap-3">
        <CoinLogo symbol={t.symbol} src={t.imageUrl} size={56} mood={mood} />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-baseline gap-2">
            <a href={tradeHref(t.symbol)} className="card-link">
              {t.symbol}
            </a>
            <span className="truncate text-[13px] font-normal text-ink-3">{t.name}</span>
          </h3>
          <p className="num mt-0.5 flex items-baseline gap-2">
            <span className="font-semibold">{formatPrice(t.priceUsd)}</span>
            <span className={`text-[13px] whitespace-nowrap ${pctClass(t.priceChange5m)}`}>
              {formatSignedPct(t.priceChange5m)} <span className="text-ink-3">5m</span>
            </span>
          </p>
        </div>
        <Spark prices={t.candles.slice(-30).map((c) => c.close)} className="h-10 w-20 shrink-0" />
      </div>

      <dl className="stats mt-3">
        <div>
          <dt>Market cap</dt>
          <dd>{formatCompactUsd(t.fdvUsd)}</dd>
        </div>
        <div>
          <dt>Volume 24h</dt>
          <dd>{formatCompactUsd(t.volume24hUsd)}</dd>
        </div>
        <div>
          <dt>Liquidity</dt>
          <dd>{formatCompactUsd(t.liquidityUsd)}</dd>
        </div>
        <div>
          <dt>Buys / sells 5m</dt>
          <dd>
            {t.buys5m} / {t.sells5m}
            <FlowBar buys={t.buys5m} sells={t.sells5m} />
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="mb-1.5 flex items-center justify-between gap-2 text-[13px]">
            <span className={`num font-semibold ${MOOD_TEXT[mood]}`}>
              {statusWord(t, portfolio.confidenceThresholdPct)} {t.verdict.winProbability}%
            </span>
            <HeldTag token={t} />
          </p>
          <ScoreMeter token={t} gate={portfolio.confidenceThresholdPct} />
        </div>
        <QuickBuy token={t} />
      </div>
      {mood !== 'buy' && t.verdict.reasons[0] && <p className="mt-2.5 text-[13px] leading-snug text-ink-3">{t.verdict.reasons[0]}</p>}
    </article>
  );
}

const SORTS = {
  score: { label: 'Agent score', get: (t: TokenSnapshot) => t.verdict.winProbability },
  price: { label: 'Price', get: (t: TokenSnapshot) => t.priceUsd },
  m5: { label: '5m', get: (t: TokenSnapshot) => t.priceChange5m },
  h1: { label: '1h', get: (t: TokenSnapshot) => t.priceChange1h },
  h24: { label: '24h', get: (t: TokenSnapshot) => t.priceChange24h },
  mc: { label: 'Market cap', get: (t: TokenSnapshot) => t.fdvUsd },
  vol: { label: 'Volume 24h', get: (t: TokenSnapshot) => t.volume24hUsd },
  liq: { label: 'Liquidity', get: (t: TokenSnapshot) => t.liquidityUsd },
} as const;
type SortKey = keyof typeof SORTS;

function CoinTable({ tokens }: { tokens: TokenSnapshot[] }) {
  const { portfolio } = useApp();
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'score', dir: -1 });
  const rows = [...tokens].sort((a, b) => (SORTS[sort.key].get(a) - SORTS[sort.key].get(b)) * sort.dir);
  const Arrow = sort.dir === 1 ? ArrowUp : ArrowDown;

  return (
    <div className="panel overflow-x-auto">
      <table className="table">
        <caption className="sr-only">All coins the agent scans. Column buttons change the order.</caption>
        <thead>
          <tr>
            <th scope="col">Coin</th>
            {(Object.keys(SORTS) as SortKey[]).map((k) => (
              <th key={k} scope="col" className="text-right!" aria-sort={sort.key === k ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
                <button type="button" onClick={() => setSort((s) => ({ key: k, dir: s.key === k && s.dir === -1 ? 1 : -1 }))}>
                  {SORTS[k].label}
                  {sort.key === k && <Arrow className="h-3 w-3" aria-hidden="true" />}
                </button>
              </th>
            ))}
            <th scope="col">Trend</th>
            <th scope="col" className="text-right!">
              Quick buy
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const mood = moodOf(t);
            return (
              <tr key={t.mint}>
                <th scope="row">
                  <a href={tradeHref(t.symbol)} className="flex items-center gap-3">
                    <CoinLogo symbol={t.symbol} src={t.imageUrl} size={36} mood={mood} />
                    <span>
                      <span className="block font-semibold">{t.symbol}</span>
                      <span className="block max-w-40 truncate text-[12.5px] font-normal text-ink-3">{t.name}</span>
                    </span>
                  </a>
                </th>
                <td className={`num text-right font-semibold whitespace-nowrap ${MOOD_TEXT[mood]}`}>
                  {statusWord(t, portfolio.confidenceThresholdPct)} {t.verdict.winProbability}%
                </td>
                <td className="num text-right font-semibold">{formatPrice(t.priceUsd)}</td>
                {[t.priceChange5m, t.priceChange1h, t.priceChange24h].map((v, i) => (
                  <td key={i} className={`num text-right ${pctClass(v)}`}>
                    {formatSignedPct(v)}
                  </td>
                ))}
                {[t.fdvUsd, t.volume24hUsd, t.liquidityUsd].map((v, i) => (
                  <td key={i} className="num text-right text-ink-2">
                    {formatCompactUsd(v)}
                  </td>
                ))}
                <td>
                  <Spark prices={t.candles.slice(-30).map((c) => c.close)} className="h-8 w-24" />
                </td>
                <td className="text-right">
                  <QuickBuy token={t} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function CoinsPage() {
  const { market, buyAmount, setBuyAmount } = useApp();
  const [view, setView] = useState<'board' | 'table'>('board');
  const amounts = AMOUNTS.includes(buyAmount) ? AMOUNTS : [...AMOUNTS, buyAmount].sort((a, b) => a - b);

  return (
    <div className="page page-fill">
      <div className="page-head">
        <h1>Coins</h1>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Quick buy amount" className="seg">
            <span className="flex items-center gap-1 pr-1 pl-2.5 text-[13px] text-ink-3">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" /> Quick buy
            </span>
            {amounts.map((a) => (
              <button key={a} type="button" aria-pressed={a === buyAmount} onClick={() => setBuyAmount(a)} className="num">
                ${a}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Layout" className="seg">
            {(['board', 'table'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
                {v === 'board' ? 'Board' : 'Table'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {view === 'table' ? (
        <CoinTable tokens={market.tokens} />
      ) : (
        <div className="board">
          {COLUMNS.map((c) => {
            const list = market.tokens.filter((t) => moodOf(t) === c.mood).sort((a, b) => b.verdict.winProbability - a.verdict.winProbability);
            return (
              <section key={c.mood} aria-labelledby={`col-${c.mood}`} className="board-col" data-mood={c.mood}>
                <header>
                  <h2 id={`col-${c.mood}`}>
                    {c.title} <span className="num font-normal text-ink-3">{list.length}</span>
                  </h2>
                  <p className="text-[13px] text-ink-3">{c.note}</p>
                </header>
                <div className="board-list">
                  {list.map((t) => (
                    <CoinCard key={t.mint} token={t} />
                  ))}
                  {list.length === 0 && <p className="p-4 text-ink-3">{c.empty}</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
