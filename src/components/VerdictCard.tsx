import type { PortfolioState, TokenSnapshot } from '../types/trading';
import type { CoinMood } from '../lib/coin';
import { CoinView } from './CoinView';
import { Rolling } from './Rolling';
import { VERDICT_WORD, moodOf } from './TokenStage';

const REGIME: Record<TokenSnapshot['verdict']['regimeLabel'], string> = {
  ACCUMULATION: 'Accumulating',
  BREAKOUT: 'Breaking out',
  CHOP: 'Choppy',
  EXHAUSTION: 'Overextended',
  SPOOF_ALERT: 'Manipulation alert',
};

const THREATS = [
  ['NONE', 'Normal'],
  ['LP_PULL', 'Pull liquidity'],
  ['WASH_SPOOF', 'Fake volume'],
] as const;

const FILL: Record<CoinMood, string> = { gold: 'var(--color-gold)', nickel: 'var(--color-ink-3)', broken: 'var(--color-iron)' };

interface VerdictCardProps {
  token: TokenSnapshot;
  portfolio: PortfolioState;
  executionMode: 'SANDBOX' | 'PHANTOM';
  walletAddress: string | null;
  scheme: 'light' | 'dark';
  busyAction: boolean;
  /** goes up by one after each buy, which sends the coin spinning */
  buys: number;
  onExecuteTrade: (token: TokenSnapshot) => void;
  onInjectThreat: (mint: string, threat: TokenSnapshot['injectedThreat']) => void;
}

export function VerdictCard({
  token,
  portfolio,
  executionMode,
  walletAddress,
  scheme,
  busyAction,
  buys,
  onExecuteTrade,
  onInjectThreat,
}: VerdictCardProps) {
  const v = token.verdict;
  const mood = moodOf(token);
  const gate = portfolio.confidenceThresholdPct;
  const size = `$${portfolio.tradeSizeUsd.toFixed(2)}`;

  const action =
    mood === 'broken'
      ? 'Trading blocked'
      : executionMode === 'PHANTOM'
        ? walletAddress
          ? `Review ${token.symbol} swap`
          : 'Connect Phantom to buy'
        : mood === 'gold'
          ? `Buy ${size} of ${token.symbol}`
          : `Buy ${size} of ${token.symbol} anyway`;

  return (
    <section aria-labelledby="verdict-heading" className="cell flex flex-col">
      <h2 id="verdict-heading" className="sr-only">
        Agent verdict for {token.symbol}
      </h2>

      <CoinView mint={token.mint} symbol={token.symbol} mood={mood} checks={v.securityChecks} scheme={scheme} spins={buys} />
      <p className="note mt-2 text-center">Drag to turn. Passed checks are stamped on the back.</p>

      <div className="mt-5 flex items-end justify-between gap-4" role="status" aria-live="polite" aria-atomic="true">
        <p className="verdict-word">{VERDICT_WORD[mood]}</p>
        <p className="num text-right text-[14px] leading-tight text-ink-2">
          <Rolling value={`${v.winProbability}%`} className="text-[1.7rem] font-semibold text-ink" />
          <br />
          sure, gate is {gate}%
        </p>
      </div>

      <div className="gauge mt-4" aria-hidden="true">
        <i style={{ width: `${v.winProbability}%`, backgroundColor: FILL[mood] }} />
        <b style={{ left: `${gate}%` }} />
      </div>

      <ul role="list" className="mt-5 space-y-1.5 text-[15px] leading-snug text-pretty">
        {v.reasons.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>

      <dl className="facts mt-4">
        <div>
          <dt>Expected value</dt>
          <dd>
            {v.expectedValuePct >= 0 ? '+' : '−'}
            {Math.abs(v.expectedValuePct)}%
          </dd>
        </div>
        <div>
          <dt>Reward to risk</dt>
          <dd>{v.riskRewardRatio.toFixed(1)} to 1</dd>
        </div>
        <div>
          <dt>Market</dt>
          <dd>{REGIME[v.regimeLabel]}</dd>
        </div>
      </dl>

      <button
        type="button"
        disabled={busyAction || mood === 'broken'}
        onClick={() => onExecuteTrade(token)}
        className={`btn mt-5 min-h-[52px]! w-full text-[15.5px]! ${mood === 'gold' ? 'btn-gold' : ''}`}
      >
        {action}
      </button>

      <div className="mt-6 border-t border-line pt-5">
        <h3 id="stress-label">Attack this coin</h3>
        <p className="note mt-1">Fake a scam on {token.symbol} and watch the agent refuse it.</p>
        <div role="group" aria-labelledby="stress-label" className="seg mt-3">
          {THREATS.map(([threat, label]) => (
            <button
              key={threat}
              type="button"
              aria-pressed={token.injectedThreat === threat}
              data-danger={threat === 'NONE' ? undefined : ''}
              onClick={() => onInjectThreat(token.mint, threat)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
