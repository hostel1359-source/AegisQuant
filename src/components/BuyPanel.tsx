import { useEffect, useState } from 'react';
import { useApp } from '../app-context';
import { MOOD_TEXT, moodOf, pctClass, signedUsd, statusWord, usd } from '../lib/view';
import type { TokenSnapshot } from '../types/trading';
import { formatAgo, formatPrice } from '../utils/format';
import { ScoreMeter } from './coin-bits';

const PRESETS = [1, 2.5, 5, 10];

function Verdict({ token }: { token: TokenSnapshot }) {
  const { portfolio } = useApp();
  const v = token.verdict;
  const gate = portfolio.confidenceThresholdPct;
  const mood = moodOf(token);
  return (
    <section aria-labelledby="verdict-heading" className="p-4">
      <h2 id="verdict-heading" className="flex items-baseline justify-between gap-3">
        Agent says
        <span className={`num text-[1.35rem] ${MOOD_TEXT[mood]}`}>
          {statusWord(token, gate)} {v.winProbability}%
        </span>
      </h2>
      <div className="mt-3">
        <ScoreMeter token={token} gate={gate} />
      </div>
      <ul role="list" className="mt-3 space-y-1.5 text-[13.5px] leading-snug text-ink-2">
        {v.reasons.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <dl className="rows mt-3">
        <div>
          <dt>Expected value</dt>
          <dd className={pctClass(v.expectedValuePct)}>
            {v.expectedValuePct >= 0 ? '+' : '−'}
            {Math.abs(v.expectedValuePct)}%
          </dd>
        </div>
        <div>
          <dt>Reward to risk</dt>
          <dd>{v.riskRewardRatio.toFixed(1)} to 1</dd>
        </div>
      </dl>
    </section>
  );
}

export function BuyPanel({ token }: { token: TokenSnapshot }) {
  const { portfolio: p, held, executionMode, walletAddress, buyAmount, setBuyAmount, busy, buy, sell } = useApp();
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [draft, setDraft] = useState(String(buyAmount));
  useEffect(() => setDraft((d) => (Number(d) === buyAmount ? d : String(buyAmount))), [buyAmount]);

  const positions = held.get(token.mint) ?? [];
  const mood = moodOf(token);
  const phantom = executionMode === 'PHANTOM';
  const amount = Number(draft);
  const maxCash = Math.floor(p.cashUsd * 100) / 100;

  let problem = '';
  if (mood === 'blocked') problem = 'Buying is blocked until this coin passes the safety checks.';
  else if (!phantom && !(amount >= 0.5)) problem = 'The smallest buy is $0.50.';
  else if (!phantom && amount > p.cashUsd) problem = `You only have ${usd(p.cashUsd)} in cash.`;

  const label = phantom
    ? walletAddress
      ? `Review ${token.symbol} swap`
      : 'Connect Phantom to buy'
    : mood === 'wait'
      ? `Buy ${token.symbol} anyway`
      : `Buy ${token.symbol}`;

  const setAmount = (v: string) => {
    setDraft(v);
    const n = Number(v);
    // only an amount you can afford carries over to the quick-buy buttons
    if (n >= 0.5 && n <= p.cashUsd) setBuyAmount(n);
  };

  return (
    <div className="divide-y divide-line">
      <section aria-label={`Trade ${token.symbol}`} className="p-4">
        <div role="group" aria-label="Side" className="sides">
          <button type="button" aria-pressed={side === 'buy'} onClick={() => setSide('buy')} data-side="buy">
            Buy
          </button>
          <button type="button" aria-pressed={side === 'sell'} onClick={() => setSide('sell')} data-side="sell">
            Sell{positions.length > 0 && <span className="num"> ({positions.length})</span>}
          </button>
        </div>

        {side === 'buy' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!problem) buy(token);
            }}
          >
            {!phantom && (
              <>
                <label htmlFor="amount" className="mt-4 flex justify-between text-[13px] text-ink-3">
                  Amount
                  <span className="num">Cash {usd(p.cashUsd)}</span>
                </label>
                <div className="amount mt-1.5">
                  <span aria-hidden="true">$</span>
                  <input
                    id="amount"
                    type="number"
                    inputMode="decimal"
                    min="0.5"
                    step="any"
                    value={draft}
                    onChange={(e) => setAmount(e.target.value)}
                    aria-describedby="buy-problem"
                  />
                </div>
                <div className="mt-2 grid grid-cols-5 gap-1.5">
                  {PRESETS.map((a) => (
                    <button key={a} type="button" onClick={() => setAmount(String(a))} aria-pressed={amount === a} className="chip num">
                      ${a}
                    </button>
                  ))}
                  <button type="button" onClick={() => setAmount(String(maxCash))} className="chip">
                    Max
                  </button>
                </div>
              </>
            )}

            <dl className="rows mt-4">
              {!phantom && (
                <div>
                  <dt>You get about</dt>
                  <dd>
                    {amount > 0 ? (amount / token.priceUsd).toLocaleString(undefined, { maximumFractionDigits: 2 }) : 0} {token.symbol}
                  </dd>
                </div>
              )}
              <div>
                <dt>Sells at {p.defaultTargetMultiple}x</dt>
                <dd className="text-up">{formatPrice(token.priceUsd * p.defaultTargetMultiple)}</dd>
              </div>
              <div>
                <dt>Stops at −15%</dt>
                <dd className="text-down">{formatPrice(token.priceUsd * 0.85)}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={Boolean(problem) || busy === token.mint}
              className={`btn mt-4 min-h-12! w-full text-[15px]! ${mood === 'wait' ? 'btn-buy-quiet' : 'btn-buy'}`}
            >
              {mood === 'blocked' ? 'Buying blocked' : label}
            </button>
            <p id="buy-problem" className="mt-2 text-[13px] text-down empty:hidden">
              {problem}
            </p>
          </form>
        ) : positions.length === 0 ? (
          <p className="py-8 text-center text-ink-3">You don’t hold any {token.symbol}.</p>
        ) : (
          <ul role="list" className="mt-4 space-y-3">
            {positions.map((t) => (
              <li key={t.id} className="rounded-lg bg-raised p-3">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="num font-semibold">{usd(t.amountUsd * t.multiple)}</span>
                  <span className={`num font-semibold ${pctClass(t.pnlUsd)}`}>
                    {t.multiple.toFixed(2)}x, {signedUsd(t.pnlUsd)}
                  </span>
                </p>
                <p className="num mt-0.5 text-[13px] text-ink-3">
                  Bought {usd(t.amountUsd)} at {formatPrice(t.entryPrice)}, {formatAgo(t.openedAt)}
                </p>
                <button type="button" disabled={busy === t.id} onClick={() => sell(t.id)} className="btn btn-sell mt-3 w-full">
                  Sell all
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Verdict token={token} />
    </div>
  );
}
