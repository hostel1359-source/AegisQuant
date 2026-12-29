import { useEffect, useState } from 'react';
import { useApp } from '../app-context';
import { EquityPanel } from '../components/EquityPanel';
import { SolCoin } from '../components/SolCoin';
import { Profit, TradesTable } from '../components/TradesTable';
import { usd } from '../lib/view';

function ResetButton() {
  const { resetPaper } = useApp();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      onClick={() => {
        if (armed) resetPaper();
        setArmed(!armed);
      }}
      className={`btn ${armed ? 'btn-sell' : ''}`}
    >
      {armed ? 'Erase trades and start over?' : 'Reset paper balance'}
    </button>
  );
}

export function PortfolioPage() {
  const { market, portfolio: p } = useApp();
  const open = market.trades.filter((t) => t.status === 'OPEN');
  const closed = market.trades.filter((t) => t.status !== 'OPEN').sort((a, b) => (b.closedAt ?? 0) - (a.closedAt ?? 0));
  const won = closed.filter((t) => t.pnlUsd > 0).length;
  const inTrades = open.reduce((sum, t) => sum + t.amountUsd + t.pnlUsd, 0);

  return (
    <div className="page">
      <div className="page-head">
        <h1>Portfolio</h1>
        <ResetButton />
      </div>

      <div className="with-aside">
        <div className="panel">
          <EquityPanel history={market.equityHistory ?? []} closed={closed} start={p.startingBalanceUsd} current={p.equityUsd} />
        </div>
        <section aria-label="Account" className="panel p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[13px] text-ink-3">Paper balance</p>
              <p className="num mt-1 text-[2.2rem] leading-none font-semibold tracking-[-0.03em]">{usd(p.equityUsd)}</p>
              <p className="mt-2 text-[14px] text-ink-2">
                <Profit value={p.equityUsd - p.startingBalanceUsd} className="font-semibold" /> total profit
              </p>
            </div>
            <SolCoin size={56} />
          </div>
          <dl className="rows mt-5">
            {(
              [
                ['Started with', usd(p.startingBalanceUsd)],
                ['Cash', usd(p.cashUsd)],
                ['In open trades', usd(inTrades)],
                ['Trades won', closed.length ? `${won} of ${closed.length}` : 'None yet'],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <div className="positions">
        <section aria-labelledby="open-heading" className="panel">
          <div className="positions-head">
            <h2 id="open-heading">
              Open trades <span className="num font-normal text-ink-3">{open.length}</span>
            </h2>
            <p>
              Profit so far <Profit value={p.unrealizedPnlUsd} className="ml-1 text-[1.25rem] font-semibold" />
            </p>
          </div>
          {open.length ? (
            <TradesTable trades={open} caption="Open trades" kind="open" />
          ) : (
            <p className="px-4 pb-5 text-ink-3">
              Nothing open. <a href="#/coins" className="link">Pick a coin</a> to buy one.
            </p>
          )}
        </section>

        <section aria-labelledby="closed-heading" className="panel">
          <div className="positions-head">
            <h2 id="closed-heading">
              Closed trades <span className="num font-normal text-ink-3">{closed.length}</span>
            </h2>
            <p>
              Profit made <Profit value={p.realizedPnlUsd} className="ml-1 text-[1.25rem] font-semibold" />
            </p>
          </div>
          {closed.length ? <TradesTable trades={closed} caption="Closed trades" kind="closed" /> : <p className="px-4 pb-5 text-ink-3">No closed trades yet.</p>}
        </section>
      </div>
    </div>
  );
}
