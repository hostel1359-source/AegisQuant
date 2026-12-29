import { useId, useState } from 'react';
import { usd } from '../lib/view';
import type { EquityPoint, TradeRecord } from '../types/trading';
import { Profit } from './TradesTable';

interface EquityPanelProps {
  history: EquityPoint[];
  closed: TradeRecord[];
  start: number;
  current: number;
}

const MIN = 60_000;
const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/** Round dollar values across the range, about four of them. */
function dollarTicks(lo: number, hi: number): number[] {
  const raw = (hi - lo) / 4;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2.5, 5, 10].map((m) => m * unit).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(v);
  return out;
}

/** Round clock times across the range, at most four, clear of the "now" label. */
function timeTicks(t0: number, t1: number): number[] {
  const step = [1, 2, 5, 10, 15, 30, 60, 120, 180, 240, 360, 720, 1440].map((m) => m * MIN).find((s) => (t1 - t0) / s <= 4) ?? 2880 * MIN;
  const zone = new Date(t1).getTimezoneOffset() * MIN;
  const out: number[] = [];
  for (let t = Math.ceil((t0 - zone) / step) * step + zone; t < t1 - (t1 - t0) * 0.12; t += step) if (t > t0 + (t1 - t0) * 0.04) out.push(t);
  return out;
}

export function EquityPanel({ history, closed, start, current }: EquityPanelProps) {
  const clip = useId();
  const [hover, setHover] = useState<number | null>(null); // 0 to 1 across the plot
  const pts = history.length > 1 ? history : [{ t: Date.now() - MIN, equity: start }, { t: Date.now(), equity: current }];
  const t0 = pts[0].t;
  const t1 = Math.max(pts[pts.length - 1].t, t0 + 1);
  const values = [...pts.map((p) => p.equity), start, current];
  const least = Math.min(...values);
  const most = Math.max(...values);
  const pad = Math.max(0.5, (most - least) * 0.12);
  const lo = least - pad;
  const hi = most + pad;

  const x = (t: number) => ((t - t0) / (t1 - t0)) * 100;
  const y = (v: number) => ((hi - v) / (hi - lo)) * 100;
  const base = y(start);
  const line = pts.map((p, i) => (i ? `H${x(p.t).toFixed(3)}V${y(p.equity).toFixed(3)}` : `M0 ${y(p.equity).toFixed(3)}`)).join('') + `V${y(current).toFixed(3)}`;
  const area = `${line}V${base}H0Z`;

  // a dot for every sale, placed on the balance it led to
  const sales = closed
    .filter((c) => c.closedAt !== null && c.closedAt >= t0)
    .map((c) => ({ trade: c, t: c.closedAt as number, equity: (pts.find((p) => p.t >= (c.closedAt as number)) ?? { equity: current }).equity }));

  const nearest = <T extends { t: number }>(list: T[], at: number): T | undefined =>
    list.reduce<T | undefined>((best, p) => (!best || Math.abs(p.t - at) < Math.abs(best.t - at) ? p : best), undefined);
  const hoverT = hover === null ? null : t0 + hover * (t1 - t0);
  const nearSale = hoverT === null ? undefined : nearest(sales, hoverT);
  const sale = nearSale && hoverT !== null && Math.abs(nearSale.t - hoverT) < (t1 - t0) * 0.02 ? nearSale : undefined;
  const point = hoverT === null ? null : (sale ?? nearest(pts, hoverT) ?? null);
  const total = current - start;

  return (
    <section aria-labelledby="equity-heading" className="cell">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 id="equity-heading">Balance over time</h2>
          <p className="mt-0.5 text-[13px] text-ink-3">Each dot is a finished trade.</p>
        </div>
        <p className="num text-[14px] text-ink-2">
          {usd(start)} at the start, <strong className="font-semibold text-ink">{usd(current)}</strong> now: <Profit value={total} className="font-semibold" />
        </p>
      </div>

      <div className="equity num">
        {dollarTicks(lo, hi).map((v) => (
          <span key={v} className="equity-y" style={{ top: `${y(v)}%` }} aria-hidden="true">
            <span>${Number.isInteger(+v.toFixed(2)) ? v.toFixed(0) : v.toFixed(2)}</span>
          </span>
        ))}
        <div
          className="equity-plot touch-pan-y"
          onPointerMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            setHover(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)));
          }}
          onPointerDown={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            setHover(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)));
          }}
          onPointerLeave={() => setHover(null)}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            role="img"
            aria-label={`Paper balance went from ${usd(start)} to ${usd(current)}, between ${usd(least)} and ${usd(most)}`}
          >
            <defs>
              <clipPath id={`${clip}up`}>
                <rect x="0" y="0" width="100" height={base} />
              </clipPath>
              <clipPath id={`${clip}down`}>
                <rect x="0" y={base} width="100" height={100 - base} />
              </clipPath>
            </defs>
            <path d={area} clipPath={`url(#${clip}up)`} fill="var(--color-up)" fillOpacity="0.16" />
            <path d={area} clipPath={`url(#${clip}down)`} fill="var(--color-down)" fillOpacity="0.2" />
            <line x1="0" x2="100" y1={base} y2={base} stroke="var(--color-ink-3)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
            <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="equity-start" style={total >= 0 ? { top: `${base}%` } : { bottom: `${100 - base}%` }} aria-hidden="true">
            Started with {usd(start)}
          </span>
          {sales.map((s) => (
            <span
              key={s.trade.id}
              className={`equity-dot ${s.trade.pnlUsd >= 0 ? 'bg-up' : 'bg-down'}`}
              style={{ left: `${x(s.t)}%`, top: `${y(s.equity)}%` }}
              aria-hidden="true"
            />
          ))}
          {!point && <span className="equity-dot equity-now" style={{ left: '100%', top: `${y(current)}%` }} aria-hidden="true" />}
          {point && (
            <>
              <span className="equity-cross" style={{ left: `${x(point.t)}%` }} aria-hidden="true" />
              {!sale && <span className="equity-dot equity-now" style={{ left: `${x(point.t)}%`, top: `${y(point.equity)}%` }} aria-hidden="true" />}
              <div className="equity-tip" style={x(point.t) > 50 ? { right: `calc(${100 - x(point.t)}% + 12px)` } : { left: `calc(${x(point.t)}% + 12px)` }}>
                <strong>{usd(point.equity)}</strong>
                <span className="text-ink-3">{clock(point.t)}</span>
                {sale ? (
                  <span>
                    Sold {sale.trade.symbol}: <Profit value={sale.trade.pnlUsd} className="font-semibold" />
                  </span>
                ) : (
                  <span>
                    <Profit value={point.equity - start} className="font-semibold" /> since the start
                  </span>
                )}
              </div>
            </>
          )}
        </div>
        <div className="equity-x" aria-hidden="true">
          {timeTicks(t0, t1).map((t) => (
            <span key={t} className={x(t) > 72 ? 'max-md:hidden' : ''} style={{ left: `${x(t)}%` }}>
              {clock(t)}
            </span>
          ))}
          <span className="equity-x-now">Now</span>
        </div>
      </div>
    </section>
  );
}
