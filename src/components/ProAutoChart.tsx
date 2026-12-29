import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { AutoLineSegment, Candle, TokenSnapshot, TradeRecord } from '../types/trading';
import { formatCompactUsd, formatPrice } from '../utils/format';

interface ProAutoChartProps {
  token: TokenSnapshot;
  activeTrade: TradeRecord | null;
  scheme: 'light' | 'dark';
}

// Canvas cannot read light-dark() tokens, so the chart keeps one palette per theme
const PALETTES = {
  light: {
    bg: '#FBFCFB', grid: '#E6EBE9', axis: '#596762', ink: '#121A18', onInk: '#FBFCFB',
    up: '#08703F', down: '#B82C1A', upVol: 'rgba(8,112,63,0.2)', downVol: 'rgba(184,44,26,0.2)',
    ema: '#4C5F86', vwap: '#765000', channel: 'rgba(22,33,30,0.055)', channelEdge: 'rgba(22,33,30,0.34)', gold: '#F0B731', onGold: '#1D1604',
  },
  dark: {
    bg: '#111715', grid: '#1C2522', axis: '#85958F', ink: '#EEF3F1', onInk: '#0F1513',
    up: '#3DDC8B', down: '#FF7A6B', upVol: 'rgba(61,220,139,0.2)', downVol: 'rgba(255,122,107,0.2)',
    ema: '#A9BCE6', vwap: '#F3C45A', channel: 'rgba(237,242,240,0.055)', channelEdge: 'rgba(237,242,240,0.36)', gold: '#F0B93A', onGold: '#1D1604',
  },
};
type Palette = (typeof PALETTES)['light'];

const FONT = '500 12px Archivo, sans-serif';
const PAD_L = 4;
const PAD_T = 14;
const VOL_H = 46;
const DRAW_MS = 1500;

/** Order the agent draws in, and how long each stroke waits before it starts (0 to 1 of DRAW_MS). */
const STROKE_AT: Partial<Record<AutoLineSegment['kind'], number>> = {
  trendline: 0,
  channel_upper: 0.18,
  channel_lower: 0.18,
  support: 0.38,
  resistance: 0.5,
  tp1: 0.66,
  tp2: 0.66,
  sl: 0.74,
};

function lineStyle(l: AutoLineSegment, C: Palette) {
  switch (l.kind) {
    case 'trendline':
      return { color: C.ink, dash: [] as number[], width: 2, label: 'Trend' };
    case 'channel_upper':
      return { color: C.channelEdge, dash: [], width: 1, label: '' };
    case 'channel_lower':
      return { color: C.channelEdge, dash: [], width: 1, label: '' };
    case 'support':
      return { color: C.up, dash: [7, 4], width: 1.5, label: 'Support' };
    case 'resistance':
      return { color: C.down, dash: [7, 4], width: 1.5, label: 'Resistance' };
    case 'tp1':
      return { color: C.up, dash: [], width: 2, label: 'Take profit 1.5x' };
    case 'tp2':
      return { color: C.up, dash: [], width: 2, label: 'Take profit 2x' };
    case 'sl':
      return { color: C.down, dash: [], width: 2, label: 'Stop loss' };
    default:
      return { color: C.ink, dash: [], width: 1.4, label: l.label };
  }
}

function Key({ pressed, onClick, swatch, children }: { pressed: boolean; onClick: () => void; swatch: ReactNode; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className="key">
      <svg viewBox="0 0 18 12" width="18" height="12" fill="none" strokeWidth="2" aria-hidden="true">
        {swatch}
      </svg>
      {children}
    </button>
  );
}

interface Shown {
  trend: boolean;
  levels: boolean;
  averages: boolean;
  targets: boolean;
}

interface Frame {
  lo: number;
  hi: number;
  last: Candle;
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export function ProAutoChart({ token, activeTrade, scheme }: ProAutoChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const [visibleCount, setVisibleCount] = useState(48);
  const [shown, setShown] = useState<Shown>({ trend: true, levels: true, averages: true, targets: true });
  const [fitTargets, setFitTargets] = useState(false);
  const [view, setView] = useState<'CHART' | 'TABLE'>('CHART');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [boxSize, setBoxSize] = useState('');
  const [fontReady, setFontReady] = useState(false);

  const start = Math.max(0, token.candles.length - visibleCount);
  const candles = useMemo(() => token.candles.slice(start), [token.candles, start]);
  const read = hoverIdx !== null && candles[hoverIdx] ? candles[hoverIdx] : candles[candles.length - 1];

  // Targets follow the rules real trades use: from your entry if you hold the coin, otherwise from the current price
  const lines = useMemo(() => {
    const pos = activeTrade?.mint === token.mint && activeTrade.status === 'OPEN' ? activeTrade : null;
    return token.drawnLines.map((l) => {
      if (l.kind === 'sl') {
        const y = pos ? pos.slPrice : token.priceUsd * 0.85;
        return { ...l, y1: y, y2: y };
      }
      if ((l.kind === 'tp1' || l.kind === 'tp2') && pos) {
        const double = pos.targetMultiple === 2;
        const y = double ? pos.tp2Price : pos.tp1Price;
        return { ...l, kind: double ? ('tp2' as const) : ('tp1' as const), y1: y, y2: y };
      }
      return l;
    });
  }, [token, activeTrade]);

  // what is on screen right now; each tick eases from here to the new data
  const live = useRef<{ mint: string; since: number; frame: Frame | null }>({ mint: '', since: 0, frame: null });

  useEffect(() => {
    void document.fonts?.load(FONT).then(() => setFontReady(true));
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(() => setBoxSize(`${box.clientWidth}x${box.clientHeight}`));
    ro.observe(box);
    return () => ro.disconnect();
  }, [view]);

  useEffect(() => {
    if (view !== 'CHART') return;
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box || candles.length < 2) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = box.clientWidth;
    const height = box.clientHeight;
    const w = Math.floor(width * dpr);
    const h = Math.floor(height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const C = PALETTES[scheme];

    const roomy = width >= 640;
    const padR = roomy ? 176 : 74; // price axis, plus a gutter for line names when there is room
    const padB = VOL_H + 18;
    const plotW = Math.max(120, width - PAD_L - padR);
    const plotH = height - PAD_T - padB;

    // price range for this data
    const lows = candles.map((c) => c.low);
    const highs = candles.map((c) => c.high);
    if (shown.targets && fitTargets) {
      for (const l of lines) {
        if (l.kind === 'tp1' || l.kind === 'tp2') highs.push(l.y1);
        if (l.kind === 'sl') lows.push(l.y1);
      }
    }
    const minP = Math.min(...lows);
    const maxP = Math.max(...highs);
    const span = maxP - minP || minP * 0.05 || 1;
    const goal: Frame = { lo: minP - span * 0.1, hi: maxP + span * 0.1, last: candles[candles.length - 1] };

    const now0 = performance.now();
    if (live.current.mint !== token.mint) live.current = { mint: token.mint, since: now0, frame: null };
    const from = live.current.frame ?? goal;
    const sameCandle = from.last.time === goal.last.time;

    const visible = (k: AutoLineSegment['kind']) => {
      if (k === 'trendline' || k === 'channel_upper' || k === 'channel_lower') return shown.trend;
      if (k === 'support' || k === 'resistance') return shown.levels;
      if (k === 'tp1' || k === 'tp2' || k === 'sl') return shown.targets;
      return true;
    };

    const draw = (f: Frame, pen: number) => {
      const { lo, hi } = f;
      const data = [...candles.slice(0, -1), f.last];
      const yOf = (p: number) => PAD_T + ((hi - p) / Math.max(1e-12, hi - lo)) * plotH;
      const xOf = (i: number) => PAD_L + ((i + 0.5) / data.length) * plotW;
      const right = PAD_L + plotW;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.font = FONT;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      const lastY = yOf(f.last.close);

      // grid + price axis
      for (let r = 0; r <= 5; r++) {
        const y = Math.round(PAD_T + (r / 5) * plotH) + 0.5;
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PAD_L, y);
        ctx.lineTo(right, y);
        ctx.stroke();
        if (Math.abs(y - lastY) > 17) {
          ctx.fillStyle = C.axis;
          ctx.fillText(formatPrice(hi - (r / 5) * (hi - lo)).replace('$', ''), right + 9, y);
        }
      }

      // volume
      const maxVol = Math.max(...data.map((c) => c.volume), 1);
      const step = plotW / data.length;
      const barW = Math.max(2, Math.round(step * 0.62));
      data.forEach((c, i) => {
        const vh = (c.volume / maxVol) * VOL_H;
        ctx.fillStyle = c.close >= c.open ? C.upVol : C.downVol;
        ctx.fillRect(xOf(i) - barW / 2, height - 4 - vh, barW, vh);
      });

      const strokeOf = (l: AutoLineSegment) => Math.max(0, Math.min(1, (pen - (STROKE_AT[l.kind] ?? 0)) / 0.26));
      const ends = (l: AutoLineSegment) => {
        // lines that begin before the visible window are cut where the window starts
        const a = l.x1Index - start;
        const b = Math.min(data.length - 1, l.x2Index - start);
        const a2 = Math.max(0, a);
        const slope = (l.y2 - l.y1) / Math.max(1, l.x2Index - l.x1Index);
        return { i1: a2, p1: l.y1 + slope * (a2 - a), i2: b, p2: l.y2 };
      };

      // channel as a filled band behind the candles
      const top = lines.find((l) => l.kind === 'channel_upper');
      const bottom = lines.find((l) => l.kind === 'channel_lower');
      if (shown.trend && top && bottom) {
        const t = ends(top);
        const b = ends(bottom);
        const k = strokeOf(top);
        const xe = mix(xOf(t.i1), xOf(t.i2), k);
        ctx.fillStyle = C.channel;
        ctx.beginPath();
        ctx.moveTo(xOf(t.i1), yOf(t.p1));
        ctx.lineTo(xe, yOf(mix(t.p1, t.p2, k)));
        ctx.lineTo(xe, yOf(mix(b.p1, b.p2, k)));
        ctx.lineTo(xOf(b.i1), yOf(b.p1));
        ctx.fill();
      }

      if (shown.averages) {
        const series = (arr: number[], color: string, dash: number[]) => {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.6;
          ctx.lineJoin = 'round';
          ctx.setLineDash(dash);
          ctx.beginPath();
          data.forEach((_, i) => {
            const v = arr[start + i];
            if (!Number.isFinite(v)) return;
            if (i === 0) ctx.moveTo(xOf(i), yOf(v));
            else ctx.lineTo(xOf(i), yOf(v));
          });
          ctx.stroke();
          ctx.restore();
        };
        series(token.ema20, C.ema, []);
        series(token.vwap, C.vwap, [2, 3]);
      }

      // candles: up filled, down hollow (shape carries meaning, not colour alone)
      data.forEach((c, i) => {
        const x = Math.round(xOf(i)) + 0.5;
        const up = c.close >= c.open;
        const col = up ? C.up : C.down;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, yOf(c.high));
        ctx.lineTo(x, yOf(c.low));
        ctx.stroke();
        const y0 = Math.min(yOf(c.open), yOf(c.close));
        const bh = Math.max(1.5, Math.abs(yOf(c.close) - yOf(c.open)));
        const bx = Math.round(xOf(i) - barW / 2);
        ctx.fillStyle = up ? col : C.bg;
        ctx.fillRect(bx, y0, barW, bh);
        if (!up) {
          ctx.lineWidth = 1.4;
          ctx.strokeRect(bx + 0.7, y0 + 0.7, barW - 1.4, Math.max(0.5, bh - 1.4));
        }
      });

      // the agent's own lines, each drawn from left to right
      const tags: { text: string; y: number; color: string; anchor: number }[] = [];
      for (const l of lines) {
        if (!visible(l.kind)) continue;
        const s = lineStyle(l, C);
        const k = strokeOf(l);
        if (k <= 0) continue;
        const target = l.kind === 'tp1' || l.kind === 'tp2' || l.kind === 'sl';
        const off = target ? (l.y1 > hi ? '↑' : l.y1 < lo ? '↓' : '') : '';
        if (off) {
          tags.push({ text: `${s.label} ${off}`, y: off === '↑' ? PAD_T : PAD_T + plotH, color: s.color, anchor: -1 });
          continue;
        }
        const e = ends(l);
        if (e.i2 <= e.i1) continue;
        ctx.save();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width;
        ctx.setLineDash(s.dash);
        ctx.beginPath();
        ctx.moveTo(xOf(e.i1), yOf(e.p1));
        ctx.lineTo(mix(xOf(e.i1), xOf(e.i2), k), yOf(mix(e.p1, e.p2, k)));
        ctx.stroke();
        ctx.restore();
        if (k < 1) {
          ctx.fillStyle = C.gold;
          ctx.beginPath();
          ctx.arc(mix(xOf(e.i1), xOf(e.i2), k), yOf(mix(e.p1, e.p2, k)), 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.label) tags.push({ text: s.label, y: yOf(e.p2), color: s.color, anchor: yOf(e.p2) });
      }

      // entry of the selected trade
      if (activeTrade && activeTrade.mint === token.mint && activeTrade.entryPrice > lo && activeTrade.entryPrice < hi) {
        const y = yOf(activeTrade.entryPrice);
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(PAD_L, y);
        ctx.lineTo(right, y);
        ctx.stroke();
        const text = `Bought here, now ${activeTrade.multiple.toFixed(2)}x`;
        const tw = ctx.measureText(text).width + 16;
        ctx.fillStyle = C.gold;
        ctx.fillRect(PAD_L, y - 11, tw, 22);
        ctx.fillStyle = C.onGold;
        ctx.fillText(text, PAD_L + 8, y + 0.5);
      }

      // names in the right gutter, pushed apart so they never overlap, with a leader back to the line
      if (tags.length) {
        tags.sort((a, b) => a.y - b.y);
        const GAP = 19;
        if (roomy) {
          for (let i = 1; i < tags.length; i++) tags[i].y = Math.max(tags[i].y, tags[i - 1].y + GAP);
          let floor = PAD_T + plotH;
          for (let i = tags.length - 1; i >= 0; i--) {
            tags[i].y = Math.min(tags[i].y, floor);
            floor = tags[i].y - GAP;
          }
          for (const t of tags) {
            const x = right + 74;
            ctx.fillStyle = t.color;
            ctx.fillText(t.text, x, t.y);
          }
        } else {
          const used: number[] = [];
          for (const t of tags) {
            let y = t.anchor < 0 ? (t.y <= PAD_T ? PAD_T + 10 : PAD_T + plotH - 10) : t.y - 9;
            while (used.some((u) => Math.abs(u - y) < 16)) y += 16;
            used.push(y);
            ctx.textAlign = 'right';
            ctx.lineWidth = 4;
            ctx.strokeStyle = C.bg;
            ctx.strokeText(t.text, right - 4, y);
            ctx.fillStyle = t.color;
            ctx.fillText(t.text, right - 4, y);
            ctx.textAlign = 'left';
          }
        }
      }

      // last price on the axis
      ctx.fillStyle = C.ink;
      ctx.fillRect(right + 2, lastY - 11, 68, 22);
      ctx.fillStyle = C.onInk;
      ctx.font = '620 12px Archivo, sans-serif';
      ctx.fillText(formatPrice(f.last.close).replace('$', ''), right + 9, lastY + 0.5);

      // crosshair
      if (hoverIdx !== null && data[hoverIdx]) {
        const x = Math.round(xOf(hoverIdx)) + 0.5;
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, PAD_T);
        ctx.lineTo(x, height - 4);
        ctx.stroke();
      }
    };

    let raf = 0;
    const loop = (now: number) => {
      const k = reduced ? 1 : Math.min(1, Math.max(0, (now - now0) / 520));
      const e = 1 - Math.pow(1 - k, 3);
      const pen = reduced ? 1 : Math.min(1, Math.max(0, (now - live.current.since) / DRAW_MS));
      const a = sameCandle ? from.last : { ...goal.last, close: goal.last.open, high: goal.last.open, low: goal.last.open };
      const f: Frame = {
        lo: mix(from.lo, goal.lo, e),
        hi: mix(from.hi, goal.hi, e),
        last: {
          ...goal.last,
          close: mix(a.close, goal.last.close, e),
          high: mix(a.high, goal.last.high, e),
          low: mix(a.low, goal.last.low, e),
        },
      };
      live.current.frame = f;
      draw(f, pen);
      if (k < 1 || pen < 1) raf = requestAnimationFrame(loop);
    };
    loop(now0);
    return () => cancelAnimationFrame(raf);
  }, [token, lines, candles, start, shown, fitTargets, activeTrade, view, hoverIdx, boxSize, scheme, fontReady]);

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const plotW = Math.max(120, rect.width - PAD_L - (rect.width >= 640 ? 176 : 74));
    const rel = (e.clientX - rect.left - PAD_L) / plotW;
    if (rel < 0 || rel > 1) return setHoverIdx(null);
    setHoverIdx(Math.min(candles.length - 1, Math.max(0, Math.floor(rel * candles.length))));
  };

  const flip = (k: keyof Shown) => setShown((s) => ({ ...s, [k]: !s[k] }));

  return (
    <section aria-labelledby="chart-heading" className="flex flex-auto flex-col border-t border-line px-3 pt-2 pb-2">
      <h2 id="chart-heading" className="sr-only">
        {token.symbol} price chart
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap gap-0.5" role="group" aria-label="Lines the agent draws">
          <Key
            pressed={shown.trend}
            onClick={() => flip('trend')}
            swatch={<><path d="M1 11 17 3" stroke="currentColor" /><path d="M1 7 17 0v5L1 12z" fill="currentColor" stroke="none" opacity=".22" /></>}
          >
            Trend channel
          </Key>
          <Key
            pressed={shown.levels}
            onClick={() => flip('levels')}
            swatch={<><path d="M1 2h16" stroke="var(--color-down)" strokeDasharray="4 2" /><path d="M1 10h16" stroke="var(--color-up)" strokeDasharray="4 2" /></>}
          >
            Support and resistance
          </Key>
          <Key
            pressed={shown.averages}
            onClick={() => flip('averages')}
            swatch={<><path d="M1 9c5 0 8-7 16-7" stroke="light-dark(#4c5f86, #a9bce6)" /><path d="M1 11c6 0 9-3 16-3" stroke="var(--color-gold-text)" strokeDasharray="2 2" /></>}
          >
            EMA 20 and VWAP
          </Key>
          <Key
            pressed={shown.targets}
            onClick={() => flip('targets')}
            swatch={<><path d="M7 2h10" stroke="var(--color-up)" /><path d="M7 10h10" stroke="var(--color-down)" /><circle cx="3" cy="6" r="2" fill="currentColor" /></>}
          >
            Targets
          </Key>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" aria-pressed={fitTargets} onClick={() => setFitTargets((v) => !v)} className={`btn btn-sm ${fitTargets ? 'btn-ink' : ''}`}>
            Fit targets
          </button>
          <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => setVisibleCount((c) => Math.min(72, c + 10))} className="btn btn-sm btn-icon">
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => setVisibleCount((c) => Math.max(20, c - 10))} className="btn btn-sm btn-icon">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setView((v) => (v === 'CHART' ? 'TABLE' : 'CHART'))} className="btn btn-sm">
            {view === 'CHART' ? 'Show table' : 'Show chart'}
          </button>
        </div>
      </div>

      {view === 'CHART' ? (
        <>
          <dl className="facts mt-1.5 px-2.5 text-[13px]!">
            {(
              [
                ['Open', formatPrice(read.open)],
                ['High', formatPrice(read.high)],
                ['Low', formatPrice(read.low)],
                ['Close', formatPrice(read.close)],
                ['Volume', formatCompactUsd(read.volume)],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div ref={boxRef} className="chart-box mt-1.5">
            <canvas
              ref={canvasRef}
              onPointerMove={onMove}
              onPointerDown={onMove}
              onPointerLeave={() => setHoverIdx(null)}
              role="img"
              aria-label={`${token.symbol} candlestick chart with the agent's trend channel, support, resistance and targets`}
              className="cursor-crosshair touch-pan-y"
            />
          </div>
        </>
      ) : (
        <div tabIndex={0} role="region" aria-label={`${token.symbol} candle table`} className="mt-3 max-h-[60vh] min-h-0 flex-1 overflow-auto px-2.5">
          <table className="w-full border-collapse text-left text-[14px]">
            <caption className="sr-only">Last 20 candles for {token.symbol}</caption>
            <thead className="sticky top-0 bg-sheet text-ink-3">
              <tr>
                {['Time', 'Open', 'High', 'Low', 'Close', 'Volume'].map((h) => (
                  <th key={h} scope="col" className="py-2 pr-4 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="num">
              {[...candles].reverse().slice(0, 20).map((c) => (
                <tr key={c.time} className="border-t border-line">
                  <td className="py-2 pr-4 text-ink-3">{new Date(c.time).toLocaleTimeString()}</td>
                  <td className="py-2 pr-4">{formatPrice(c.open)}</td>
                  <td className="py-2 pr-4">{formatPrice(c.high)}</td>
                  <td className="py-2 pr-4">{formatPrice(c.low)}</td>
                  <td className={`py-2 pr-4 ${c.close >= c.open ? 'text-up' : 'text-down'}`}>{formatPrice(c.close)}</td>
                  <td className="py-2 text-ink-3">{formatCompactUsd(c.volume)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
