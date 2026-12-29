import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { AppContext, type AppState, type ExecutionMode } from './app-context';
import { StatusBar, TopBar } from './components/Shell';
import { useColorScheme } from './hooks/useColorScheme';
import { useRoute, type Page } from './hooks/useRoute';
import { moodOf } from './lib/view';
import { AgentPage } from './pages/AgentPage';
import { CoinsPage } from './pages/CoinsPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { SignalsPage } from './pages/SignalsPage';
import { TradePage } from './pages/TradePage';
import type { MarketStreamPayload, PortfolioState, TokenSnapshot, TradeRecord } from './types/trading';

const PhantomModal = lazy(() => import('./components/PhantomModal').then((m) => ({ default: m.PhantomModal })));

const TITLES: Record<Page, string> = { coins: 'Coins', trade: 'Trade', signals: 'Signals', portfolio: 'Portfolio', agent: 'Agent' };
const API_DOWN = 'Check that the API is running.';

async function post<T>(url: string, body?: unknown): Promise<{ ok: boolean; data: T }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: res.ok, data: (await res.json()) as T };
}

export function App() {
  const route = useRoute();
  const { scheme, toggle: toggleScheme } = useColorScheme();
  const [market, setMarket] = useState<MarketStreamPayload | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastSymbol, setLastSymbol] = useState<string | null>(null);
  const [executionMode, setExecutionMode] = useState<ExecutionMode>('SANDBOX');
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletBalanceSol, setWalletBalanceSol] = useState<number | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);
  const [pendingSwapToken, setPendingSwapToken] = useState<TokenSnapshot | null>(null);
  const [buyAmount, setBuyAmount] = useState(2.5);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: number; msg: string; kind: 'ok' | 'err' } | null>(null);
  const [gateDraft, setGateDraft] = useState<number | null>(null);
  const gateTimers = useRef<{ send?: number; release?: number }>({});
  const toastSeq = useRef(0);
  const main = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const es = new EventSource('/api/stream');
    es.onmessage = (ev) => {
      try {
        setMarket(JSON.parse(ev.data) as MarketStreamPayload);
        setConnected(true);
      } catch {
        // skip a malformed tick
      }
    };
    // the browser retries on its own; until then say so instead of showing stale prices as live
    es.onerror = () => setConnected(false);
    return () => es.close();
  }, []);

  const showToast = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    const id = ++toastSeq.current;
    setToast({ id, msg, kind });
    window.setTimeout(() => setToast((c) => (c?.id === id ? null : c)), 4000);
  }, []);

  const tokens = market?.tokens;
  const byMint = useMemo(() => new Map((tokens ?? []).map((t) => [t.mint, t])), [tokens]);
  const held = useMemo(() => {
    const m = new Map<string, TradeRecord[]>();
    for (const t of market?.trades ?? []) if (t.status === 'OPEN') m.set(t.mint, [...(m.get(t.mint) ?? []), t]);
    return m;
  }, [market?.trades]);

  // The trade page remembers its coin; the first visit opens the strongest buy signal
  const wanted = (route.symbol ?? lastSymbol)?.toLowerCase();
  const token =
    tokens?.find((t) => t.symbol.toLowerCase() === wanted) ??
    tokens?.filter((t) => moodOf(t) === 'buy').sort((a, b) => b.verdict.winProbability - a.verdict.winProbability)[0] ??
    tokens?.[0] ??
    null;
  const tradeSymbol = token?.symbol ?? '';
  useEffect(() => {
    if (route.page === 'trade' && tradeSymbol) setLastSymbol(tradeSymbol);
  }, [route.page, tradeSymbol]);

  useEffect(() => {
    document.title = `${route.page === 'trade' && tradeSymbol ? tradeSymbol : TITLES[route.page]} | AegisQuant`;
  }, [route.page, tradeSymbol]);
  useEffect(() => {
    // braces matter: newer browsers return a promise here, which React would take for a cleanup function
    window.scrollTo(0, 0);
  }, [route.page, route.symbol]);

  const updateConfig = useCallback(
    async (patch: Partial<PortfolioState>) => {
      try {
        setMarket((await post<MarketStreamPayload>('/api/agent/config', patch)).data);
      } catch {
        showToast(`Could not save the setting. ${API_DOWN}`, 'err');
      }
    },
    [showToast]
  );

  // The gate follows the hand immediately; the server hears about it once the drag settles for a moment
  const changeGate = useCallback(
    (pct: number) => {
      setGateDraft(pct);
      const t = gateTimers.current;
      window.clearTimeout(t.send);
      window.clearTimeout(t.release);
      t.send = window.setTimeout(() => {
        void updateConfig({ confidenceThresholdPct: pct }).then(() => {
          t.release = window.setTimeout(() => setGateDraft(null), 150);
        });
      }, 90);
    },
    [updateConfig]
  );

  async function attack(mint: string, threat: TokenSnapshot['injectedThreat']) {
    try {
      setMarket((await post<MarketStreamPayload>(`/api/tokens/${encodeURIComponent(mint)}/inject-risk`, { threat })).data);
    } catch {
      showToast(`Could not run the attack. ${API_DOWN}`, 'err');
    }
  }

  async function buy(t: TokenSnapshot) {
    if (executionMode === 'PHANTOM') {
      setPendingSwapToken(t);
      setWalletOpen(true);
      return;
    }
    try {
      setBusy(t.mint);
      const { ok, data } = await post<{ error?: string; trade: TradeRecord; state: MarketStreamPayload }>('/api/trade/execute', {
        mint: t.mint,
        mode: 'PAPER_MANUAL',
        amountUsd: buyAmount,
      });
      if (!ok) return showToast(data.error || 'The agent refused this trade.', 'err');
      setMarket(data.state);
      showToast(`Bought $${data.trade.amountUsd.toFixed(2)} of ${t.symbol} with paper money.`);
    } catch {
      showToast(`The trade did not go through. ${API_DOWN}`, 'err');
    } finally {
      setBusy(null);
    }
  }

  async function recordPhantomTrade(t: TokenSnapshot, signature: string) {
    try {
      const { ok, data } = await post<{ error?: string; trade: TradeRecord; state: MarketStreamPayload }>('/api/trade/execute', {
        mint: t.mint,
        mode: 'PHANTOM_LIVE',
        txSignature: signature,
      });
      if (!ok) return showToast(data.error || 'Could not log the Phantom swap.', 'err');
      setMarket(data.state);
      showToast(`${t.symbol} swap added to your trades. Nothing was sent on-chain.`);
    } catch {
      showToast('Could not log the Phantom swap.', 'err');
    }
  }

  async function sell(id: string) {
    try {
      setBusy(id);
      const { ok, data } = await post<{ error?: string; trade: TradeRecord; state: MarketStreamPayload }>(`/api/trade/${encodeURIComponent(id)}/sell`);
      if (!ok) return showToast(data.error || 'Could not sell this trade.', 'err');
      setMarket(data.state);
      showToast(`Sold ${data.trade.symbol} at ${data.trade.multiple.toFixed(2)}x.`);
    } catch {
      showToast(`Could not sell this trade. ${API_DOWN}`, 'err');
    } finally {
      setBusy(null);
    }
  }

  async function resetPaper() {
    try {
      setMarket((await post<MarketStreamPayload>('/api/sandbox/reset')).data);
      showToast('Paper balance reset.');
    } catch {
      showToast(`Could not reset the paper balance. ${API_DOWN}`, 'err');
    }
  }

  if (!market || !token) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6">
        <p role="status" className="text-[1.2rem] font-semibold">
          Connecting to the market feed…
        </p>
      </main>
    );
  }

  const state: AppState = {
    market,
    portfolio: gateDraft === null ? market.portfolio : { ...market.portfolio, confidenceThresholdPct: gateDraft },
    byMint,
    held,
    connected,
    scheme,
    executionMode,
    walletAddress,
    buyAmount,
    setBuyAmount,
    busy,
    buy,
    sell,
    attack,
    updateConfig,
    changeGate,
    resetPaper,
  };

  return (
    <AppContext value={state}>
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          // the hash holds the page, so move focus by hand
          e.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </a>
      <TopBar
        page={route.page}
        tradeSymbol={tradeSymbol}
        walletBalanceSol={walletBalanceSol}
        onToggleScheme={toggleScheme}
        onOpenWallet={() => {
          setPendingSwapToken(null);
          setWalletOpen(true);
        }}
      />

      <main ref={main} id="main" tabIndex={-1} className="outline-none">
        {route.page === 'coins' && <CoinsPage />}
        {route.page === 'trade' && <TradePage token={token} />}
        {route.page === 'signals' && <SignalsPage />}
        {route.page === 'portfolio' && <PortfolioPage />}
        {route.page === 'agent' && <AgentPage onModeChange={setExecutionMode} />}
      </main>

      <StatusBar />

      <div aria-live="polite" className="toasts">
        {toast && (
          <div key={toast.id} className="toast" data-kind={toast.kind}>
            {toast.msg}
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss message">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <Suspense fallback={null}>
        <PhantomModal
          open={walletOpen}
          walletAddress={walletAddress}
          walletBalanceSol={walletBalanceSol}
          pendingSwapToken={pendingSwapToken}
          targetMultiple={state.portfolio.defaultTargetMultiple}
          onClose={() => setWalletOpen(false)}
          onConnected={(a, b) => {
            setWalletAddress(a);
            setWalletBalanceSol(b);
          }}
          onDisconnected={() => {
            setWalletAddress(null);
            setWalletBalanceSol(null);
          }}
          onRecordPhantomTrade={recordPhantomTrade}
        />
      </Suspense>
    </AppContext>
  );
}

export default App;
