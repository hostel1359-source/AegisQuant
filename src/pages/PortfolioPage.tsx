import { useEffect, useState } from 'react';
import { useApp } from '../app-context';
import { EquityPanel } from '../components/EquityPanel';
import { SolCoin } from '../components/SolCoin';
import { TradesTable } from '../components/TradesTable';
import { pctClass, signedUsd, usd } from '../lib/view';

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
  const closed = market.trades.filter((t) => t.status !== 'OPEN');

  return (
    <div className="page">
      <div className="page-head">
        <h1>Portfolio</h1>
        <ResetButton />
      </div>

      <div className="with-aside">
        <div className="panel">
          <EquityPanel history={market.equityHistory ?? []} start={p.startingBalanceUsd} current={p.equityUsd} />
        </div>
        <section aria-label="Account" className="panel p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[13px] text-ink-3">Paper balance</p>
              <p className="num mt-1 text-[2.2rem] leading-none font-semibold tracking-[-0.03em]">{usd(p.equityUsd)}</p>
            </div>
            <SolCoin size={56} />
          </div>
          <dl className="rows mt-5">
            {(
              [
                ['Cash', usd(p.cashUsd), ''],
                ['Open profit', signedUsd(p.unrealizedPnlUsd), pctClass(p.unrealizedPnlUsd)],
                ['Closed profit', signedUsd(p.realizedPnlUsd), pctClass(p.realizedPnlUsd)],
                ['Win rate', `${p.winRatePct}%`, ''],
                ['Trades', String(p.totalTrades), ''],
              ] as const
            ).map(([k, v, cls]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className={cls}>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section aria-labelledby="open-heading" className="panel mt-3">
        <h2 id="open-heading" className="px-4 pt-4 pb-2">
          Open positions <span className="num font-normal text-ink-3">{open.length}</span>
        </h2>
        {open.length ? (
          <TradesTable trades={open} caption="Open positions" />
        ) : (
          <p className="px-4 pb-5 text-ink-3">
            Nothing open. <a href="#/coins" className="link">Pick a coin</a> to buy one.
          </p>
        )}
      </section>

      <section aria-labelledby="closed-heading" className="panel mt-3">
        <h2 id="closed-heading" className="px-4 pt-4 pb-2">
          Closed trades <span className="num font-normal text-ink-3">{closed.length}</span>
        </h2>
        {closed.length ? <TradesTable trades={closed} caption="Closed trades" /> : <p className="px-4 pb-5 text-ink-3">No closed trades yet.</p>}
      </section>
    </div>
  );
}
