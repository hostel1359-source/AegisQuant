import { useApp } from '../app-context';
import { moodOf, tradeHref, usd } from '../lib/view';
import type { TradeRecord } from '../types/trading';
import { formatAgo, formatPrice } from '../utils/format';
import { CoinLogo } from './coin-bits';

const STATUS: Record<TradeRecord['status'], string> = {
  OPEN: 'Open',
  'TP_1.5X': 'Hit 1.5x target',
  'TP_2.0X': 'Hit 2x target',
  STOPPED: 'Hit stop loss',
  MANUAL_SELL: 'Sold by hand',
};

const MODE: Record<TradeRecord['mode'], string> = { PAPER_AUTO: 'Autopilot', PAPER_MANUAL: 'You', PHANTOM_LIVE: 'Phantom' };

const STOP = 0.85;

/** A dollar result: green with a plus, red with a minus, plain when it rounds to nothing. */
export function Profit({ value, className = '' }: { value: number; className?: string }) {
  const flat = Math.abs(value) < 0.005;
  return (
    <span className={`num ${flat ? 'text-ink-2' : value > 0 ? 'text-up' : 'text-down'} ${className}`}>
      {flat ? '' : value > 0 ? '+' : '−'}
      {usd(Math.abs(value))}
    </span>
  );
}

/** Where a position sits between its stop (left end) and its target (right end). The tick is the entry. */
function Journey({ trade }: { trade: TradeRecord }) {
  const pos = (m: number) => Math.max(0, Math.min(100, ((m - STOP) / (trade.targetMultiple - STOP)) * 100));
  const entry = pos(1);
  const now = pos(trade.multiple);
  return (
    <div className={`journey ${trade.multiple >= 1 ? 'text-up' : 'text-down'}`} aria-hidden="true">
      <span className="run" style={{ left: `${Math.min(entry, now)}%`, width: `${Math.abs(now - entry)}%` }} />
      <span className="tick" style={{ left: `${entry}%` }} />
      <span className="dot" style={{ left: `${now}%` }} />
    </div>
  );
}

interface TradesTableProps {
  trades: TradeRecord[];
  caption: string;
  kind: 'open' | 'closed' | 'mixed';
}

/** Each row reads left to right as plain money: what went in, what it is worth, what that made. */
export function TradesTable({ trades, caption, kind }: TradesTableProps) {
  const { byMint, sell, busy } = useApp();
  return (
    <div className="trades">
      <table className="table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Coin</th>
            {kind === 'open' && (
              <th scope="col" className="t-journey">
                Stop to target
              </th>
            )}
            <th scope="col" className="t-paid text-right!">
              You paid
            </th>
            <th scope="col" className="text-right!">
              {kind === 'open' ? 'Worth now' : kind === 'closed' ? 'Sold for' : 'Worth or sold for'}
            </th>
            <th scope="col" className="text-right!">
              Profit
            </th>
            <th scope="col" className={`text-right! ${kind === 'closed' ? 't-why' : ''}`}>
              {kind === 'closed' ? 'Why it sold' : <span className="sr-only">Sell</span>}
            </th>
          </tr>
        </thead>
        <tbody>
          {trades.map((t) => {
            const token = byMint.get(t.mint);
            const isOpen = t.status === 'OPEN';
            const pct = (t.pnlUsd / t.amountUsd) * 100;
            return (
              <tr key={t.id}>
                <th scope="row">
                  <a href={tradeHref(t.symbol)} className="flex items-center gap-3">
                    <CoinLogo symbol={t.symbol} src={token?.imageUrl} size={36} mood={token && moodOf(token)} />
                    <span>
                      <span className="block font-semibold">{t.symbol}</span>
                      <span className="t-sub">
                        {isOpen ? (
                          <>
                            <span className="t-mode">{MODE[t.mode]}, </span>
                            {formatAgo(t.openedAt)}
                          </>
                        ) : (
                          `Sold ${formatAgo(t.closedAt ?? t.openedAt)}`
                        )}
                      </span>
                      <span className="t-sub t-small">{isOpen ? `Paid ${usd(t.amountUsd)}` : STATUS[t.status]}</span>
                    </span>
                  </a>
                </th>
                {kind === 'open' && (
                  <td className="t-journey">
                    <Journey trade={t} />
                  </td>
                )}
                <td className="t-paid num text-right">
                  {usd(t.amountUsd)}
                  <span className="t-sub">at {formatPrice(t.entryPrice)}</span>
                </td>
                <td className="num text-right">
                  {usd(t.amountUsd + t.pnlUsd)}
                  <span className="t-sub t-price">at {formatPrice(t.exitPrice ?? t.currentPrice)}</span>
                </td>
                <td className="text-right whitespace-nowrap">
                  <Profit value={t.pnlUsd} className="text-[1.1rem] font-semibold" />
                  <span className="t-sub num">
                    {pct >= 0 ? '+' : '−'}
                    {Math.abs(pct).toFixed(1)}%
                  </span>
                </td>
                <td className={`text-right whitespace-nowrap ${kind === 'closed' ? 't-why' : ''}`}>
                  {isOpen ? (
                    <button type="button" disabled={busy === t.id} onClick={() => sell(t.id)} aria-label={`Sell ${t.symbol}, trade ${t.id}`} className="btn btn-sm btn-sell">
                      Sell
                    </button>
                  ) : (
                    <span className="text-ink-2">{STATUS[t.status]}</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
