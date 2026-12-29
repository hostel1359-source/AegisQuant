import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { coinFontReady, type CoinMood } from '../lib/coin';
import { scoreForY, yForScore, type StageLayout } from '../lib/stageLayout';
import type { StageScene } from '../lib/stageScene';
import type { TokenSnapshot } from '../types/trading';
import { formatPrice, formatSignedPct } from '../utils/format';

export const moodOf = (t: TokenSnapshot): CoinMood =>
  !t.verdict.verified ? 'broken' : t.verdict.decision === 'YES' ? 'gold' : 'nickel';

/** A coin can clear the gate and still wait, so say what it is waiting for. */
function stageWord(t: TokenSnapshot, gate: number): string {
  const mood = moodOf(t);
  if (mood !== 'nickel' || t.verdict.winProbability < gate) return VERDICT_WORD[mood];
  return t.verdict.regimeLabel === 'EXHAUSTION' ? 'Overheated' : 'Wait';
}

export const VERDICT_WORD: Record<CoinMood, string> = { gold: 'Buy', nickel: 'Skip', broken: 'Blocked' };

const GATE_MIN = 55;
const GATE_MAX = 85;

interface TokenStageProps {
  tokens: TokenSnapshot[];
  /** open position multiple by mint */
  held: Map<string, number>;
  selectedMint: string;
  gate: number;
  paused: boolean;
  scheme: 'light' | 'dark';
  onSelectToken: (mint: string) => void;
  onGateChange: (pct: number) => void;
  children: ReactNode;
}

export function TokenStage({ tokens, held, selectedMint, gate, paused, scheme, onSelectToken, onGateChange, children }: TokenStageProps) {
  const root = useRef<HTMLElement | null>(null);
  const host = useRef<HTMLDivElement | null>(null);
  const rail = useRef<HTMLDivElement | null>(null);
  const list = useRef<HTMLUListElement | null>(null);
  const label = useRef<HTMLSpanElement | null>(null);
  const handle = useRef<HTMLDivElement | null>(null);
  const scene = useRef<StageScene | null>(null);
  const [flat, setFlat] = useState(false);
  const layout = useRef<StageLayout | null>(null);
  const drag = useRef(false);
  const gateRef = useRef(gate);
  gateRef.current = gate;
  const latest = useRef({ tokens, selectedMint, gate, paused, scheme });
  latest.current = { tokens, selectedMint, gate, paused, scheme };

  const toStage = (ts: TokenSnapshot[]) =>
    ts.map((t) => ({ mint: t.mint, symbol: t.symbol, score: t.verdict.winProbability, mood: moodOf(t) }));

  const measure = useCallback(() => {
    const el = root.current;
    if (!el || !rail.current || !list.current || !label.current) return;
    const box = el.getBoundingClientRect();
    const l: StageLayout = {
      width: Math.round(box.width),
      height: Math.round(box.height),
      top: rail.current.getBoundingClientRect().top - box.top,
      floor: label.current.getBoundingClientRect().top - box.top - 10,
      left: parseFloat(getComputedStyle(list.current).paddingLeft) || 0,
      contentWidth: (list.current.firstElementChild as HTMLElement).offsetWidth * list.current.childElementCount,
      scrollX: rail.current.scrollLeft,
      columns: list.current.childElementCount || 1,
    };
    layout.current = l;
    scene.current?.setLayout(l);
    el.style.setProperty('--gate-y', `${yForScore(gateRef.current, l)}px`);
    el.style.setProperty('--track', `${yForScore(0, l) - yForScore(100, l)}px`);
    el.style.setProperty('--zero', `${l.height - yForScore(0, l)}px`);
  }, []);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (root.current) ro.observe(root.current);
    if (rail.current) ro.observe(rail.current);
    return () => ro.disconnect();
  }, [measure]);

  useEffect(() => {
    let alive = true;
    let io: IntersectionObserver | null = null;
    void Promise.all([import('../lib/stageScene'), coinFontReady()])
      .then(([m]) => {
        if (!alive || !host.current) return;
        const L = latest.current;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const s = new m.StageScene(host.current, toStage(L.tokens), reduced);
        scene.current = s;
        s.setScheme(L.scheme);
        s.setGate(L.gate);
        s.setSelected(L.selectedMint);
        s.setPaused(L.paused);
        measure();
        io = new IntersectionObserver(([e]) => s.setVisible(e?.isIntersecting ?? true));
        io.observe(host.current);
      })
      .catch(() => alive && setFlat(true));
    return () => {
      alive = false;
      io?.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [measure]);

  useEffect(() => scene.current?.setTokens(toStage(tokens)), [tokens]);
  useEffect(() => scene.current?.setSelected(selectedMint), [selectedMint]);
  useEffect(() => scene.current?.setPaused(paused), [paused]);
  useEffect(() => scene.current?.setScheme(scheme), [scheme]);
  useEffect(() => {
    scene.current?.setGate(gate);
    measure();
  }, [gate, measure]);

  // keep the chosen coin in view when the rail is wider than the screen
  useEffect(() => {
    const r = rail.current;
    const btn = r?.querySelector<HTMLElement>(`[data-mint="${CSS.escape(selectedMint)}"]`);
    if (!r || !btn || r.scrollWidth <= r.clientWidth) return;
    r.scrollTo({ left: btn.offsetLeft - (r.clientWidth - btn.offsetWidth) / 2, behavior: 'smooth' });
  }, [selectedMint]);

  const gateFromY = (clientY: number) => {
    const l = layout.current;
    if (!l || !root.current) return;
    const y = clientY - root.current.getBoundingClientRect().top;
    const pct = Math.round(Math.min(GATE_MAX, Math.max(GATE_MIN, scoreForY(y, l))));
    if (pct !== gateRef.current) onGateChange(pct);
  };

  return (
    <section ref={root} aria-labelledby="page-title" className="stage" data-flat={flat || undefined}>
      <div ref={host} aria-hidden="true" className="stage-canvas" />
      <div className="stage-head">{children}</div>

      <div
        ref={rail}
        className="stage-rail"
        onScroll={() => {
          const l = layout.current;
          if (l && rail.current) scene.current?.setLayout((layout.current = { ...l, scrollX: rail.current.scrollLeft }));
        }}
      >
        <ul ref={list} role="list" aria-label="Scanned coins">
          {tokens.map((t, i) => {
            const mood = moodOf(t);
            const up = t.priceChange5m >= 0;
            const sel = t.mint === selectedMint;
            return (
              <li key={t.mint}>
                <button
                  type="button"
                  data-mint={t.mint}
                  aria-pressed={sel}
                  onClick={() => onSelectToken(t.mint)}
                  onPointerEnter={() => scene.current?.setHovered(t.mint)}
                  onPointerLeave={() => scene.current?.setHovered('')}
                  className="stage-col"
                >
                  {flat && (
                    <span
                      aria-hidden="true"
                      className="flat-coin"
                      data-mood={mood}
                      style={{ bottom: `calc(var(--zero) + var(--track) * ${Math.max(0, (t.verdict.winProbability - 40) / 60)})` }}
                    >
                      {t.symbol}
                    </span>
                  )}
                  <span ref={i === 0 ? label : undefined} className="stage-label">
                    <span className="stage-symbol" data-long={t.symbol.length > 6 || undefined}>{t.symbol}</span>
                    <span className={`stage-change ${up ? 'text-up' : 'text-down'}`}>{formatSignedPct(t.priceChange5m)}</span>
                    <span className="stage-verdict" data-mood={mood}>
                      {stageWord(t, gate)} {t.verdict.winProbability}%
                    </span>
                    <span className="stage-price">{formatPrice(t.priceUsd)}</span>
                    <span className="stage-held">{held.has(t.mint) ? `You hold it, ${held.get(t.mint)!.toFixed(2)}x` : ''}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div
        ref={handle}
        role="slider"
        tabIndex={0}
        aria-label="Buy gate, minimum confidence"
        aria-orientation="vertical"
        aria-valuemin={GATE_MIN}
        aria-valuemax={GATE_MAX}
        aria-valuenow={gate}
        aria-valuetext={`${gate}%`}
        className="gate-handle"
        onPointerDown={(e) => {
          drag.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => drag.current && gateFromY(e.clientY)}
        onPointerUp={() => (drag.current = false)}
        onPointerCancel={() => (drag.current = false)}
        onKeyDown={(e) => {
          const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
          if (!step) return;
          e.preventDefault();
          onGateChange(Math.min(GATE_MAX, Math.max(GATE_MIN, gate + step)));
        }}
      >
        <span>Buy gate</span>
        <strong>{gate}%</strong>
        <svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true">
          <path d="M1.5 6 5 2l3.5 4M1.5 10 5 14l3.5-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </div>
    </section>
  );
}
