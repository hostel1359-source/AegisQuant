import { CHECK_GLYPHS } from '../lib/glyphs';
import type { TokenSnapshot } from '../types/trading';

interface ScoreBreakdownProps {
  token: TokenSnapshot;
  gate: number;
}

export function CheckGlyph({ id, size = 22 }: { id: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={CHECK_GLYPHS[id]} />
    </svg>
  );
}

export function ScoreBreakdown({ token, gate }: ScoreBreakdownProps) {
  const v = token.verdict;
  const checks = v.securityChecks;
  const earned = checks.reduce((s, c) => s + (c.passed ? c.weight : 0), 0);
  const passed = checks.filter((c) => c.passed).length;
  const adj = v.winProbability - earned;

  return (
    <section aria-labelledby="score-heading" className="cell">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="score-heading">
          Why {token.symbol} scores {v.winProbability}%
        </h2>
        <p className="num text-[14px] text-ink-2">
          {passed} of {checks.length} checks passed
        </p>
      </div>

      {/* width of each block = the points that check is worth */}
      <div className="score-bar mt-3" aria-hidden="true">
        {checks.map((c) => (
          <span key={c.id} data-pass={c.passed} style={{ flex: c.weight }}>
            <CheckGlyph id={c.id} />
          </span>
        ))}
      </div>

      <ul role="list" className="mt-3 grid gap-x-10 md:grid-cols-2">
        {checks.map((c) => (
          <li key={c.id} className="grid grid-cols-[26px_1fr_auto] items-start gap-x-3 border-t border-line py-3">
            <span className={c.passed ? 'text-ink' : 'text-down'}>
              <CheckGlyph id={c.id} />
            </span>
            <span className="leading-snug">
              <span className="font-semibold">
                {c.label}
                <span className="sr-only">{c.passed ? ', passed' : ', failed'}</span>
              </span>
              <span className={`block text-[14px] ${c.passed ? 'text-ink-3' : 'text-down'}`}>{c.detail}</span>
            </span>
            <span className={`num text-[14px] ${c.passed ? 'font-semibold' : 'text-down'}`}>{c.passed ? `+${c.weight}` : `0 of ${c.weight}`}</span>
          </li>
        ))}
      </ul>

      <dl className="facts border-t border-line pt-4">
        <div>
          <dt>Checks</dt>
          <dd>{earned}</dd>
        </div>
        <div>
          <dt>Market signals and score limits</dt>
          <dd>
            {adj >= 0 ? '+' : '−'}
            {Math.abs(adj)}
          </dd>
        </div>
        <div>
          <dt>Score</dt>
          <dd className="font-bold!">
            {v.winProbability}, {v.winProbability >= gate ? `clears the ${gate} gate` : `${gate - v.winProbability} short of the ${gate} gate`}
          </dd>
        </div>
      </dl>
    </section>
  );
}
