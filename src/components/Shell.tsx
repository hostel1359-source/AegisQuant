import { useEffect, useId, useRef, useState } from 'react';
import { Bot, ChartCandlestick, LayoutGrid, Moon, Pause, Play, Radio, Search, Sun, Wallet, type LucideIcon } from 'lucide-react';
import { useApp } from '../app-context';
import type { Page } from '../hooks/useRoute';
import { EVENT_KIND, MOOD_TEXT, moodOf, pctClass, signedUsd, statusWord, tradeHref, usd } from '../lib/view';
import { formatPrice } from '../utils/format';
import { CoinLogo } from './coin-bits';
import { SolCoin } from './SolCoin';

const NAV: { page: Page; label: string; icon: LucideIcon }[] = [
  { page: 'coins', label: 'Coins', icon: LayoutGrid },
  { page: 'trade', label: 'Trade', icon: ChartCandlestick },
  { page: 'signals', label: 'Signals', icon: Radio },
  { page: 'portfolio', label: 'Portfolio', icon: Wallet },
  { page: 'agent', label: 'Agent', icon: Bot },
];

/** A coin cut by the gate: the part above the line is gold. */
function Mark() {
  return (
    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
      <path d="M3.2 10.5a14 14 0 0 1 25.6 0z" fill="var(--color-gold)" />
      <path d="M2.3 13.5h27.4a14 14 0 1 1-27.4 0z" fill="currentColor" />
    </svg>
  );
}

function CoinSearch() {
  const { market, portfolio } = useApp();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement | null>(null);
  const id = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== '/' || e.ctrlKey || e.metaKey || el.closest('input, textarea, [contenteditable]')) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const needle = q.trim().toLowerCase();
  const hits = market.tokens.filter((t) => `${t.symbol} ${t.name}`.toLowerCase().includes(needle) || t.mint.toLowerCase() === needle);
  const go = (symbol: string) => {
    window.location.hash = tradeHref(symbol);
    setQ('');
    setOpen(false);
    input.current?.blur();
  };

  return (
    <div className="search">
      <Search className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
      <input
        ref={input}
        type="text"
        role="combobox"
        aria-label="Search coins"
        aria-expanded={open}
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={open && hits[active] ? `${id}-${active}` : undefined}
        placeholder="Search coins"
        autoComplete="off"
        spellCheck={false}
        value={q}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
            if (hits.length) setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length);
          } else if (e.key === 'Enter' && hits[active]) go(hits[active].symbol);
          else if (e.key === 'Escape') {
            setQ('');
            input.current?.blur();
          }
        }}
      />
      <kbd aria-hidden="true">/</kbd>
      {open && (
        <ul id={id} role="listbox" aria-label="Coins" className="search-list">
          {hits.map((t, i) => (
            <li
              key={t.mint}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              // mousedown fires before the input loses focus and closes the list
              onMouseDown={(e) => {
                e.preventDefault();
                go(t.symbol);
              }}
              onMouseEnter={() => setActive(i)}
            >
              <CoinLogo symbol={t.symbol} src={t.imageUrl} size={30} mood={moodOf(t)} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{t.symbol}</span>
                <span className="block truncate text-[12.5px] text-ink-3">{t.name}</span>
              </span>
              <span className="num text-right text-[13px]">
                {formatPrice(t.priceUsd)}
                <span className={`block text-[12.5px] ${MOOD_TEXT[moodOf(t)]}`}>
                  {statusWord(t, portfolio.confidenceThresholdPct)} {t.verdict.winProbability}%
                </span>
              </span>
            </li>
          ))}
          {hits.length === 0 && <li className="text-ink-3">No coin matches “{q}”.</li>}
        </ul>
      )}
    </div>
  );
}

interface TopBarProps {
  page: Page;
  tradeSymbol: string;
  walletBalanceSol: number | null;
  onToggleScheme: () => void;
  onOpenWallet: () => void;
}

export function TopBar({ page, tradeSymbol, walletBalanceSol, onToggleScheme, onOpenWallet }: TopBarProps) {
  const { portfolio: p, scheme, walletAddress } = useApp();
  const themeLabel = scheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  const href = (to: Page) => (to === 'trade' ? tradeHref(tradeSymbol) : `#/${to}`);

  return (
    <header className="topbar">
      <a href="#/coins" className="brand" aria-label="AegisQuant, all coins">
        <Mark />
        <span className="max-xl:hidden">AegisQuant</span>
      </a>

      <nav aria-label="Sections" className="mainnav">
        {NAV.map(({ page: to, label, icon: Icon }) => (
          <a key={to} href={href(to)} aria-current={page === to ? 'page' : undefined}>
            <Icon className="h-5 w-5 md:hidden" aria-hidden="true" />
            {label}
          </a>
        ))}
      </nav>

      <CoinSearch />

      <a href="#/portfolio" className="balance" aria-label={`Paper balance ${usd(p.equityUsd)}`}>
        <SolCoin size={30} />
        <span className="flex flex-col items-end">
          <span className="num font-semibold">{usd(p.equityUsd)}</span>
          <span className={`num text-[12.5px] ${pctClass(p.equityUsd - p.startingBalanceUsd)}`}>{signedUsd(p.equityUsd - p.startingBalanceUsd)}</span>
        </span>
      </a>
      <button type="button" onClick={onToggleScheme} aria-label={themeLabel} title={themeLabel} className="btn btn-icon max-md:hidden">
        {scheme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
      </button>
      <button type="button" onClick={onOpenWallet} className={`btn ${walletAddress ? '' : 'btn-ink'}`}>
        {walletAddress ? (
          <span className="num">
            {walletAddress.slice(0, 4)}…{walletAddress.slice(-4)}
            {walletBalanceSol !== null && <span className="max-lg:hidden">, {walletBalanceSol.toFixed(3)} SOL</span>}
          </span>
        ) : (
          'Connect'
        )}
      </button>
    </header>
  );
}

export function StatusBar() {
  const { market, portfolio: p, connected, updateConfig } = useApp();
  const open = market.trades.filter((t) => t.status === 'OPEN').length;
  const latest = market.events.find((e) => EVENT_KIND[e.kind].group !== 'system');
  const feed = !connected ? 'Reconnecting…' : p.paused ? 'Feed paused' : p.feedMode === 'LIVE_SOLANA' ? 'Live prices' : 'Simulated prices';

  return (
    <footer className="statusbar">
      <button type="button" onClick={() => updateConfig({ paused: !p.paused })} aria-label={`${feed}. ${p.paused ? 'Resume feed' : 'Pause feed'}`}>
        <span className={`h-2 w-2 rounded-full ${!connected ? 'bg-down' : p.paused ? 'bg-ink-3' : 'bg-up'}`} aria-hidden="true" />
        {feed}
        {p.paused ? <Play className="h-3 w-3" aria-hidden="true" /> : <Pause className="h-3 w-3" aria-hidden="true" />}
      </button>
      <a href="#/agent">
        Autopilot <strong className={p.autoPilotEnabled ? 'text-up' : 'text-ink'}>{p.autoPilotEnabled ? 'on' : 'off'}</strong>
      </a>
      <a href="#/agent" className="num">
        Buy gate <strong>{p.confidenceThresholdPct}%</strong>
      </a>
      <a href="#/portfolio" className="num">
        Open positions <strong>{open}</strong>
      </a>
      {latest && (
        <a href="#/signals" className="ml-auto min-w-0">
          <span className="truncate">{latest.text}</span>
        </a>
      )}
      <span className={`shrink-0 text-ink-3 max-xl:hidden ${latest ? '' : 'ml-auto'}`}>Paper-trading prototype, not financial advice</span>
    </footer>
  );
}
