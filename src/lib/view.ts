import type { AgentEvent, TokenSnapshot } from '../types/trading';

/** What the agent would do with a coin right now. */
export type Mood = 'buy' | 'wait' | 'blocked';

export const moodOf = (t: TokenSnapshot): Mood => (!t.verdict.verified ? 'blocked' : t.verdict.decision === 'YES' ? 'buy' : 'wait');

/** A coin can clear the gate and still wait, so say which of the two it is. */
export function statusWord(t: TokenSnapshot, gate: number): string {
  const mood = moodOf(t);
  if (mood === 'buy') return 'Buy';
  if (mood === 'blocked') return 'Blocked';
  if (t.verdict.winProbability < gate) return 'Skip';
  return t.verdict.regimeLabel === 'EXHAUSTION' ? 'Overheated' : 'Wait';
}

export const MOOD_TEXT: Record<Mood, string> = { buy: 'text-gold-text', wait: 'text-ink-2', blocked: 'text-down' };

export type SignalGroup = 'signal' | 'trade' | 'block' | 'system';

export const EVENT_KIND: Record<AgentEvent['kind'], { word: string; cls: string; group: SignalGroup }> = {
  signal: { word: 'Signal', cls: 'tag-gold', group: 'signal' },
  buy: { word: 'Bought', cls: 'tag-up', group: 'trade' },
  sell: { word: 'Sold', cls: 'tag-ink', group: 'trade' },
  stop: { word: 'Stopped', cls: 'tag-down', group: 'trade' },
  block: { word: 'Blocked', cls: 'tag-down', group: 'block' },
  scan: { word: 'Scan', cls: 'tag-ink', group: 'system' },
  config: { word: 'Setting', cls: 'tag-ink', group: 'system' },
};

export const pctClass = (n: number) => (n >= 0 ? 'text-up' : 'text-down');
export const signedUsd = (n: number) => `${n >= 0 ? '+' : '−'}$${Math.abs(n).toFixed(2)}`;
export const usd = (n: number) => `$${n.toFixed(2)}`;
export const tradeHref = (symbol: string) => `#/trade/${encodeURIComponent(symbol)}`;
