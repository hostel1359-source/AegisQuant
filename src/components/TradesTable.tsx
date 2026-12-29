import { useApp } from '../app-context';
import { moodOf, pctClass, signedUsd, tradeHref, usd } from '../lib/view';
import type { TradeRecord } from '../types/trading';
import { formatAgo, formatPrice } from '../utils/format';
import { CoinLogo } from './coin-bits';

const STATUS: Record<TradeRecord['status'], string> = {
  OPEN: 'Open',
  'TP_1.5X': 'Hit 1.5x target',
  'TP_2.0X': 'Hit 2x target',
  STOPPED: 'Stopped out',
  MANUAL_SELL: 'Sold by hand',
};

const MODE: Record<TradeRecord['mode'], string> = { PAPER_AUTO: 'Autopilot', PAPER_MANUAL: 'You', PHANTOM_LIVE: 'Phantom' };

const STOP = 0.85;

/** Where a position sits between its stop (left end) and its target (right end). The tick is the entry. */
function Journey({ trade }: { trade: TradeRecord }) {
  const pos = (m: number) => Math.max(0, Math.min(100, ((m - STOP) / (trade.targetMultiple - STOP)) * 100));
  const entry = pos(1);
  const now = pos(trade.multiple);
  return (
    <div className={`journey ${pctClass(trade.multiple - 1)}`} aria-hidden="true">
      <span className="run" style={{ left: `${Math.min(entry, now)}%`, width: `${Math.abs(now - entry)}%` }} />
      <span className="tick" style={{ left: `${entry}%` }} />
      <span className="dot" style={{ left: `${now}%` }} />
    </div>
  );
}

export function TradesTable({ trades, caption }: { trades: TradeRecord[]; caption: string }) {
  const { byMint, sell, busy } = useApp();
  return (
    <div className="overflow-x-auto">
      <table className="table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Coin</th>
            <th scope="col" className="wide-only w-[22%]">
              Stop to target
            </th>
            <th scope="col" className="wide-only text-right!">
              Bought at
            </th>
            <th scope="col" className="wide-only text-right!">
              Now or sold at
            </th>
            <th scope="col" className="text-right!">
              Result
            </th>
            <th scope="col" className="text-right!">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {trades.map((t) => {
            const token = byMint.get(t.mint);
            return (
              <tr key={t.id}>
                <th scope="row">
                  <a href={tradeHref(t.symbol)} className="flex items-center gap-3">
                    <CoinLogo symbol={t.symbol} src={token?.imageUrl} size={36} mood={token && moodOf(token)} />
                    <span>
                      <span className="block font-semibold">{t.symbol}</span>
                      <span className="block text-[12.5px] font-normal whitespace-nowrap text-ink-3">
                        {MODE[t.mode]}, {formatAgo(t.openedAt)}
                      </span>
                    </span>
                  </a>
                </th>
                <td className="wide-only">
                  <Journey trade={t} />
                </td>
                <td className="num wide-only text-right text-ink-2">{formatPrice(t.entryPrice)}</td>
                <td className="num wide-only text-right">{formatPrice(t.exitPrice ?? t.currentPrice)}</td>
                <td className={`num text-right whitespace-nowrap ${pctClass(t.pnlUsd)}`}>
                  <span className="font-semibold">{t.multiple.toFixed(2)}x</span>
                  <span className="block text-[12.5px]">
                    {signedUsd(t.pnlUsd)} on {usd(t.amountUsd)}
                  </span>
                </td>
                <td className="text-right whitespace-nowrap">
                  {t.status === 'OPEN' ? (
                    <button type="button" disabled={busy === t.id} onClick={() => sell(t.id)} aria-label={`Sell ${t.symbol}, trade ${t.id}`} className="btn btn-sm btn-sell">
                      Sell
                    </button>
                  ) : (
                    <span className={t.status === 'STOPPED' ? 'text-down' : 'text-ink-2'}>{STATUS[t.status]}</span>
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
