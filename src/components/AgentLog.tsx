import { useEffect, useRef } from 'react';
import type { AgentEvent } from '../types/trading';

interface AgentLogProps {
  events: AgentEvent[];
  onSelectToken: (mint: string) => void;
}

const KIND: Record<AgentEvent['kind'], { word: string; cls: string }> = {
  buy: { word: 'Bought', cls: 'text-gold-text' },
  sell: { word: 'Sold', cls: 'text-ink' },
  stop: { word: 'Stopped', cls: 'text-down' },
  block: { word: 'Blocked', cls: 'text-down' },
  signal: { word: 'Signal', cls: 'text-ink' },
  scan: { word: 'Scan', cls: 'text-ink-3' },
  config: { word: 'Setting', cls: 'text-ink-3' },
};

const clock = (t: number) =>
  new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

export function AgentLog({ events, onSelectToken }: AgentLogProps) {
  // only entries that arrive after the first render light up
  const seenRef = useRef<number | null>(null);
  const seen = seenRef.current;
  useEffect(() => {
    seenRef.current = Math.max(seenRef.current ?? 0, ...events.map((e) => e.id));
  }, [events]);

  return (
    <section aria-labelledby="log-heading" className="cell flex h-full min-h-[460px] flex-col">
      <h2 id="log-heading">What the agent did</h2>
      <div className="relative mt-4 flex-1">
        <div role="region" aria-label="Agent log entries, newest first" tabIndex={0} className="absolute inset-0 overflow-y-auto pr-2">
          <ol>
            {events.map((e) => {
              const k = KIND[e.kind];
              const cls = `log-row ${seen !== null && e.id > seen ? 'log-enter' : ''}`;
              const body = (
                <>
                  <span className="num text-[13px] leading-[1.55] text-ink-3">{clock(e.t)}</span>
                  <span>
                    <span className={`block text-[13px] font-semibold ${k.cls}`}>{k.word}</span>
                    {e.text}
                  </span>
                </>
              );
              return (
                <li key={e.id}>
                  {e.mint ? (
                    <button type="button" onClick={() => onSelectToken(e.mint as string)} className={cls} aria-label={`${e.text}. Open ${e.symbol} chart`}>
                      {body}
                    </button>
                  ) : (
                    <div className={cls}>{body}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
