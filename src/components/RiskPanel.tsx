import type { CSSProperties } from 'react';
import type { PortfolioState, TokenSnapshot } from '../types/trading';
import { formatPrice } from '../utils/format';

interface RiskPanelProps {
  token: TokenSnapshot;
  portfolio: PortfolioState;
  onUpdateConfig: (patch: Partial<PortfolioState>) => void;
  onGateChange: (pct: number) => void;
}

export function RiskPanel({ token, portfolio, onUpdateConfig, onGateChange }: RiskPanelProps) {
  const gate = portfolio.confidenceThresholdPct;
  const target = portfolio.defaultTargetMultiple;

  return (
    <section aria-labelledby="rules-heading" className="cell">
      <h2 id="rules-heading">Trading rules</h2>

      <div className="mt-5">
        <label htmlFor="gate" className="flex items-baseline justify-between gap-3">
          <span className="font-semibold">Buy gate</span>
          <span className="num font-semibold">{gate}%</span>
        </label>
        <input
          id="gate"
          type="range"
          min={55}
          max={85}
          step={1}
          value={gate}
          style={{ '--fill': `${((gate - 55) / 30) * 100}%` } as CSSProperties}
          onChange={(e) => onGateChange(Number(e.target.value))}
          className="mt-1"
        />
        <p className="note">The agent never buys below this confidence.</p>
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <p id="tp-label" className="font-semibold">
          Take profit
        </p>
        <div role="group" aria-labelledby="tp-label" className="seg mt-2">
          {([1.5, 2.0] as const).map((m) => (
            <button key={m} type="button" aria-pressed={target === m} onClick={() => onUpdateConfig({ defaultTargetMultiple: m })}>
              {m === 2 ? 'Double, 2x' : 'Half again, 1.5x'}
            </button>
          ))}
        </div>
        <p className="note num mt-2">
          If it bought {token.symbol} now, it would sell at {formatPrice(token.priceUsd * target)}.
        </p>
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <p className="flex items-baseline justify-between gap-3">
          <span className="font-semibold">Stop loss</span>
          <span className="num font-semibold">15% down</span>
        </p>
        <p className="note num mt-1">
          For {token.symbol} that is {formatPrice(token.priceUsd * 0.85)}.
        </p>
      </div>
    </section>
  );
}
