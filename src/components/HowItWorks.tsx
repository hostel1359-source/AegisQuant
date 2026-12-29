const STEPS = [
  {
    title: 'It reads the market',
    body: 'Price, liquidity and order flow come from DexScreener. The agent fits a trend channel, support, resistance, EMA 20 and VWAP to the candles.',
  },
  {
    title: 'It tries to say no',
    body: 'Six weighted checks build the score. One of them shuffles the same returns 60 times, so a lucky streak cannot pass as a trend.',
  },
  {
    title: 'It trades by its own rules',
    body: 'Above the gate it buys. Every position gets a take-profit at 1.5x or 2x and a stop 15% below entry, set the moment it opens.',
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="cell grid gap-x-12 gap-y-8 py-14! lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]">
      <div>
        <h2 id="how-heading" className="text-[2rem]!">
          How the agent decides
        </h2>
        <p className="mt-3 max-w-[36ch] text-ink-2">
          Built for the Decision Intelligence theme. The agent loop and the safety layer also cover Agentic AI and AI Security.
        </p>
      </div>
      <ol className="grid gap-x-10 gap-y-7 sm:grid-cols-3">
        {STEPS.map((s) => (
          <li key={s.title}>
            <h3>{s.title}</h3>
            <p className="mt-2 text-ink-2">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
