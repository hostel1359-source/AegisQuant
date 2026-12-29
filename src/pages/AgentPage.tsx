import { useState, type CSSProperties } from 'react';
import { useApp, type ExecutionMode } from '../app-context';
import { CoinLogo, ScoreMeter } from '../components/coin-bits';
import { MOOD_TEXT, moodOf, statusWord, tradeHref } from '../lib/view';
import type { TokenSnapshot } from '../types/trading';

const THREATS: { id: TokenSnapshot['injectedThreat']; label: string }[] = [
  { id: 'NONE', label: 'Normal' },
  { id: 'LP_PULL', label: 'Pull liquidity' },
  { id: 'WASH_SPOOF', label: 'Fake volume' },
];

const STEPS = [
  { title: 'It reads the market', body: 'Price, liquidity and order flow come from DexScreener. The agent fits a trend channel, support, resistance and averages to the candles.' },
  { title: 'It tries to say no', body: 'Six weighted checks build the score. One shuffles the same returns 60 times, so a lucky streak cannot pass as a trend.' },
  { title: 'It trades by its own rules', body: 'Above the gate it buys. Every position gets a take-profit and a stop 15% below entry the moment it opens.' },
];

function Rules({ onModeChange }: { onModeChange: (m: ExecutionMode) => void }) {
  const { portfolio: p, updateConfig, changeGate, executionMode } = useApp();
  const gate = p.confidenceThresholdPct;
  return (
    <section aria-labelledby="rules-heading" className="panel p-5">
      <h2 id="rules-heading">Trading rules</h2>
      <div className="rules mt-2">
        <div>
          <div>
            <p id="autopilot-label" className="font-semibold">Autopilot</p>
            <p id="autopilot-desc" className="note">Buys on its own, up to 3 positions at once.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={p.autoPilotEnabled}
            aria-labelledby="autopilot-label"
            aria-describedby="autopilot-desc"
            onClick={() => updateConfig({ autoPilotEnabled: !p.autoPilotEnabled })}
            className="switch"
          >
            <i />
          </button>
        </div>
        <div>
          <div>
            <label htmlFor="gate" className="font-semibold">Buy gate</label>
            <p className="note">The agent never buys below this confidence.</p>
          </div>
          <div className="flex items-center gap-4">
            <input
              id="gate"
              type="range"
              min={55}
              max={85}
              value={gate}
              style={{ '--fill': `${((gate - 55) / 30) * 100}%` } as CSSProperties}
              onChange={(e) => changeGate(Number(e.target.value))}
            />
            <span className="num w-10 text-right font-semibold">{gate}%</span>
          </div>
        </div>
        <div>
          <div>
            <p id="tp-label" className="font-semibold">Take profit</p>
            <p className="note">Used for the next buy, yours or the agent’s.</p>
          </div>
          <div role="group" aria-labelledby="tp-label" className="seg">
            {([1.5, 2.0] as const).map((m) => (
              <button key={m} type="button" aria-pressed={p.defaultTargetMultiple === m} onClick={() => updateConfig({ defaultTargetMultiple: m })} className="num">
                {m}x
              </button>
            ))}
          </div>
        </div>
        <div>
          <div>
            <p id="size-label" className="font-semibold">Autopilot trade size</p>
            <p className="note">What the agent spends on each buy.</p>
          </div>
          <div role="group" aria-labelledby="size-label" className="seg">
            {[2.5, 4.5, 7.5].map((n) => (
              <button key={n} type="button" aria-pressed={p.tradeSizeUsd === n} onClick={() => updateConfig({ tradeSizeUsd: n })} className="num">
                ${n.toFixed(2)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div>
            <p id="mode-label" className="font-semibold">Your own buys</p>
            <p className="note">Phantom shows a real quote but never sends a transaction.</p>
          </div>
          <div role="group" aria-labelledby="mode-label" className="seg">
            {(
              [
                ['SANDBOX', 'Paper money'],
                ['PHANTOM', 'Phantom'],
              ] as const
            ).map(([m, label]) => (
              <button key={m} type="button" aria-pressed={executionMode === m} onClick={() => onModeChange(m)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function StressTest() {
  const { market, portfolio, attack } = useApp();
  const [mint, setMint] = useState(market.tokens[0].mint);
  const t = market.tokens.find((x) => x.mint === mint) ?? market.tokens[0];
  const mood = moodOf(t);
  const failed = t.verdict.securityChecks.filter((c) => !c.passed);
  return (
    <section aria-labelledby="stress-heading" className="panel p-5">
      <h2 id="stress-heading">Attack a coin</h2>
      <p className="note mt-1">Fake a scam and watch the agent refuse it.</p>

      <div role="group" aria-label="Coin to attack" className="mt-4 flex flex-wrap gap-2">
        {market.tokens.map((x) => (
          <button key={x.mint} type="button" aria-pressed={x.mint === t.mint} aria-label={x.symbol} title={x.symbol} onClick={() => setMint(x.mint)} className="pick">
            <CoinLogo symbol={x.symbol} src={x.imageUrl} size={42} />
          </button>
        ))}
      </div>

      <div role="group" aria-label={`What happens to ${t.symbol}`} className="seg mt-4">
        {THREATS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={t.injectedThreat === id} data-danger={id === 'NONE' ? undefined : ''} onClick={() => attack(t.mint, id)}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-lg bg-raised p-4" role="status">
        <p className="flex items-baseline justify-between gap-3 font-semibold">
          <a href={tradeHref(t.symbol)} className="link">{t.symbol}</a>
          <span className={`num text-[1.2rem] ${MOOD_TEXT[mood]}`}>
            {statusWord(t, portfolio.confidenceThresholdPct)} {t.verdict.winProbability}%
          </span>
        </p>
        <div className="mt-3">
          <ScoreMeter token={t} gate={portfolio.confidenceThresholdPct} />
        </div>
        <ul role="list" className="mt-3 space-y-1 text-[13.5px]">
          {failed.map((c) => (
            <li key={c.id} className="text-ink-2">
              <span className="font-semibold text-down">Failed: {c.label.toLowerCase()}.</span> {c.detail}
            </li>
          ))}
          {failed.length === 0 && <li className="text-ink-2">Passes all {t.verdict.securityChecks.length} checks.</li>}
        </ul>
      </div>
    </section>
  );
}

export function AgentPage({ onModeChange }: { onModeChange: (m: ExecutionMode) => void }) {
  return (
    <div className="page">
      <div className="page-head">
        <h1>Agent</h1>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Rules onModeChange={onModeChange} />
        <StressTest />
      </div>
      <section aria-labelledby="how-heading" className="panel mt-3 p-5">
        <h2 id="how-heading">How it decides</h2>
        <ol className="mt-4 grid gap-x-10 gap-y-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p className="mt-1.5 text-[14px] text-ink-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
