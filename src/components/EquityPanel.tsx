import { useState } from 'react';
import type { EquityPoint } from '../types/trading';

interface EquityPanelProps {
  history: EquityPoint[];
  start: number;
  current: number;
}

const W = 600;
const H = 150;
const PAD = 10;

const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

export function EquityPanel({ history, start, current }: EquityPanelProps) {
  const [hover, setHover] = useState<number | null>(null);
  const pts = history.length > 1 ? history : [{ t: Date.now() - 60_000, equity: start }, { t: Date.now(), equity: current }];
  const values = pts.map((p) => p.equity);
  const lo = Math.min(...values, start);
  const hi = Math.max(...values, start);
  const span = hi - lo || 1;
  // Points are spaced evenly: closed trades on the left, live snapshots on the right
  const x = (i: number) => (i / (pts.length - 1)) * W;
  const y = (v: number) => PAD + (1 - (v - lo) / span) * (H - PAD * 2);

  const line = pts.map((p, i) => (i ? `H${x(i).toFixed(1)}V${y(p.equity).toFixed(1)}` : `M0 ${y(p.equity).toFixed(1)}`)).join('');
  const at = hover !== null && pts[hover] ? hover : pts.length - 1;
  const point = pts[at];
  const delta = point.equity - start;

  return (
    <section aria-labelledby="equity-heading" className="cell">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="equity-heading">Balance over time</h2>
        <p className="num text-[14px] text-ink-2">
          {hover !== null ? clock(point.t) : 'Now'} <strong className="font-semibold text-ink">${point.equity.toFixed(2)}</strong>,{' '}
          <span className={delta >= 0 ? 'text-up' : 'text-down'}>
            {delta >= 0 ? '+' : '−'}${Math.abs(delta).toFixed(2)}
          </span>{' '}
          since the ${start.toFixed(0)} start
        </p>
      </div>

      <div
        className="relative mt-5 h-56 touch-pan-y"
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          setHover(Math.max(0, Math.min(pts.length - 1, Math.round(((e.clientX - b.left) / b.width) * (pts.length - 1)))));
        }}
        onPointerLeave={() => setHover(null)}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Paper balance went from $${start.toFixed(2)} to $${current.toFixed(2)}, between $${lo.toFixed(2)} and $${hi.toFixed(2)}`}
          className="absolute inset-0 h-full w-full"
        >
          <path d={`${line}V${y(start)}H0Z`} fill="currentColor" fillOpacity="0.09" />
          <line x1="0" x2={W} y1={y(start)} y2={y(start)} stroke="var(--color-line-strong)" vectorEffect="non-scaling-stroke" />
          <path d={line} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
        <span
          className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-[3px] ring-sheet"
          style={{ left: `${(at / (pts.length - 1)) * 100}%`, top: `${(y(point.equity) / H) * 100}%` }}
          aria-hidden="true"
        />
      </div>
      <div className="num mt-2 flex justify-between text-[13px] text-ink-3" aria-hidden="true">
        <span>{clock(pts[0].t)}</span>
        <span>now</span>
      </div>
    </section>
  );
}
