import { Moon, Pause, Play, Sun } from 'lucide-react';
import type { PortfolioState } from '../types/trading';

interface TopNavProps {
  portfolio: PortfolioState;
  walletAddress: string | null;
  walletBalanceSol: number | null;
  executionMode: 'SANDBOX' | 'PHANTOM';
  scheme: 'light' | 'dark';
  onToggleScheme: (origin: HTMLElement) => void;
  onModeChange: (mode: 'SANDBOX' | 'PHANTOM') => void;
  onTogglePause: () => void;
  onOpenWalletModal: () => void;
}

/** A coin cut by the gate: the part above the line is gold. */
function Mark() {
  return (
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
      <path d="M3.2 10.5a14 14 0 0 1 25.6 0z" fill="var(--color-gold)" />
      <path d="M2.3 13.5h27.4a14 14 0 1 1-27.4 0z" fill="currentColor" />
    </svg>
  );
}

export function TopNav({
  portfolio,
  walletAddress,
  walletBalanceSol,
  executionMode,
  scheme,
  onToggleScheme,
  onModeChange,
  onTogglePause,
  onOpenWalletModal,
}: TopNavProps) {
  const feed = portfolio.paused ? 'Feed paused' : portfolio.feedMode === 'LIVE_SOLANA' ? 'Live prices' : 'Simulated prices';
  const themeLabel = scheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <header className="nav">
      <a href="#terminal" className="brand">
        <Mark />
        AegisQuant
      </a>

      <div className="nav-tools">
        <button type="button" onClick={onTogglePause} className="btn btn-quiet" aria-label={`${feed}. ${portfolio.paused ? 'Resume feed' : 'Pause feed'}`}>
          <span
            className={`h-2 w-2 rounded-full ${portfolio.paused ? 'bg-ink-3' : 'feed-dot bg-up'}`}
            aria-hidden="true"
          />
          {feed}
          {portfolio.paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>

        <div role="group" aria-label="Trading mode" className="seg">
          {(
            [
              ['SANDBOX', 'Paper money'],
              ['PHANTOM', 'Phantom'],
            ] as const
          ).map(([mode, label]) => (
            <button key={mode} type="button" aria-pressed={executionMode === mode} onClick={() => onModeChange(mode)}>
              {label}
            </button>
          ))}
        </div>

        <button type="button" onClick={(e) => onToggleScheme(e.currentTarget)} aria-label={themeLabel} title={themeLabel} className="btn btn-icon">
          {scheme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
        </button>

        <button type="button" onClick={onOpenWalletModal} className={`btn ${walletAddress ? '' : 'btn-ink'}`}>
          {walletAddress ? (
            <span className="num">
              {walletAddress.slice(0, 4)}…{walletAddress.slice(-4)}
              {walletBalanceSol !== null ? `, ${walletBalanceSol.toFixed(3)} SOL` : ''}
            </span>
          ) : (
            <span>
              Connect<span className="max-sm:sr-only"> Phantom</span>
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
