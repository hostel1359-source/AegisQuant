import type { TradeRecord } from '../types/trading';
import { formatAgo, formatPrice } from '../utils/format';

interface LastTradesPanelProps {
  trades: TradeRecord[];
  selectedTradeId: string | null;
  onSelectTrade: (trade: TradeRecord) => void;
  onSellTrade: (tradeId: string) => void;
}

const STATUS: Record<TradeRecord['status'], string> = {
  OPEN: 'Open',
  'TP_1.5X': 'Hit 1.5x target',
  'TP_2.0X': 'Hit 2x target',
  STOPPED: 'Stopped out',
  MANUAL_SELL: 'Sold by hand',
};

const MODE: Record<TradeRecord['mode'], string> = {
  PAPER_AUTO: 'Autopilot',
  PAPER_MANUAL: 'You',
  PHANTOM_LIVE: 'Phantom',
};

const STOP = 0.85;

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

export function LastTradesPanel({ trades, selectedTradeId, onSelectTrade, onSellTrade }: LastTradesPanelProps) {
  const open = trades.filter((t) => t.status === 'OPEN').length;

  return (
    <section aria-labelledby="trades-heading" className="cell">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="trades-heading">Last {trades.length} trades</h2>
        <p className="num text-[14px] text-ink-2">
          {open} open, {trades.length - open} closed
        </p>
      </div>

      <div className="mt-5 -mx-3 overflow-x-auto">
        <table className="trades">
          <caption className="sr-only">Recent trades with entry, current or exit price, result and status. Select a row to open its chart.</caption>
          <thead>
            <tr>
              <th scope="col">Coin</th>
              <th scope="col" className="wide-only w-[24%]">
                Stop to target
              </th>
              <th scope="col" className="wide-only">Entry</th>
              <th scope="col" className="wide-only">Now or exit</th>
              <th scope="col">Result</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {trades.map((t) => {
              const gain = t.pnlUsd >= 0;
              return (
                <tr key={t.id} data-on={t.id === selectedTradeId} onClick={() => onSelectTrade(t)}>
                  <th scope="row" className="font-normal">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTrade(t);
                      }}
                      aria-label={`Open chart for ${t.symbol} trade ${t.id}`}
                      className="cursor-pointer border-0 bg-transparent p-0 text-left text-inherit"
                    >
                      <span className="block text-[15px] font-bold tracking-[-0.01em]">{t.symbol}</span>
                      <span className="block text-[13px] text-ink-3">
                        {MODE[t.mode]}, {formatAgo(t.openedAt)}
                      </span>
                    </button>
                  </th>
                  <td className="wide-only">
                    <Journey trade={t} />
                  </td>
                  <td className="num wide-only text-ink-2">{formatPrice(t.entryPrice)}</td>
                  <td className="num wide-only">{formatPrice(t.exitPrice ?? t.currentPrice)}</td>
                  <td className={`num whitespace-nowrap ${gain ? 'text-up' : 'text-down'}`}>
                    <strong className="font-semibold">{t.multiple.toFixed(2)}x</strong>
                    <span className="block text-[13px]">
                      {gain ? '+' : '−'}${Math.abs(t.pnlUsd).toFixed(2)} on ${t.amountUsd.toFixed(2)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    {t.status === 'OPEN' ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSellTrade(t.id);
                        }}
                        aria-label={`Sell ${t.symbol} trade ${t.id} now`}
                        className="btn btn-sm btn-ink"
                      >
                        Sell now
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
    </section>
  );
}
