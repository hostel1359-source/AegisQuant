import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { TokenSnapshot } from '../types/trading';
import { formatPrice } from '../utils/format';

type PhantomProvider = {
  isPhantom?: boolean;
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey: { toString: () => string } }>;
  disconnect: () => Promise<void>;
};

declare global {
  interface Window {
    phantom?: { solana?: PhantomProvider };
    solana?: PhantomProvider;
  }
}

interface PhantomModalProps {
  open: boolean;
  walletAddress: string | null;
  walletBalanceSol: number | null;
  pendingSwapToken: TokenSnapshot | null;
  targetMultiple: 1.5 | 2.0;
  onClose: () => void;
  onConnected: (address: string, solBalance: number | null) => void;
  onDisconnected: () => void;
  onRecordPhantomTrade: (token: TokenSnapshot, signature: string) => void;
}

interface QuoteState {
  loading: boolean;
  live: boolean;
  out: string;
  impact: string;
  note: string;
}

export function PhantomModal({
  open,
  walletAddress,
  walletBalanceSol,
  pendingSwapToken,
  targetMultiple,
  onClose,
  onConnected,
  onDisconnected,
  onRecordPhantomTrade,
}: PhantomModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [solAmount, setSolAmount] = useState('0.05');
  const [quote, setQuote] = useState<QuoteState | null>(null);

  const provider = typeof window !== 'undefined' ? window.phantom?.solana || window.solana : undefined;
  const hasPhantom = Boolean(provider?.isPhantom);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    else if (!open && dlg.open) dlg.close();
  }, [open]);

  useEffect(() => {
    if (!open || !pendingSwapToken) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    const sol = Math.max(0.005, Number(solAmount) || 0.05);
    const lamports = Math.round(sol * 1_000_000_000);
    setQuote({ loading: true, live: false, out: 'Asking Jupiter for a route…', impact: '–', note: '' });

    fetch(`/api/jupiter/quote?outputMint=${encodeURIComponent(pendingSwapToken.mint)}&amountLamports=${lamports}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.live && data.quote) {
          setQuote({
            loading: false,
            live: true,
            out: `${data.quote.outAmount} base units`,
            impact: `${Number(data.quote.priceImpactPct || 0).toFixed(3)}%`,
            note: 'Live quote from Jupiter.',
          });
        } else {
          setQuote({
            loading: false,
            live: false,
            out: `About ${((sol * 185) / Math.max(1e-8, pendingSwapToken.priceUsd)).toFixed(2)} ${pendingSwapToken.symbol}`,
            impact: `${data.priceImpactPct || '0.18'}%`,
            note: 'Jupiter could not be reached from this network, so this is an estimate.',
          });
        }
      })
      .catch(() => {
        if (!cancelled) setQuote({ loading: false, live: false, out: 'No quote', impact: '–', note: 'The quote request timed out.' });
      });

    return () => {
      cancelled = true;
    };
  }, [open, pendingSwapToken, solAmount]);

  async function fetchSolBalance(pubkey: string): Promise<number | null> {
    try {
      const res = await fetch('https://api.mainnet-beta.solana.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getBalance', params: [pubkey] }),
        signal: AbortSignal.timeout(4000),
      });
      const json = await res.json();
      const lamports = json?.result?.value;
      return typeof lamports === 'number' ? lamports / 1_000_000_000 : null;
    } catch {
      return null;
    }
  }

  async function handleConnect() {
    setErrMsg(null);
    setStatusMsg(null);
    if (!provider) {
      setErrMsg('Phantom is not installed in this browser. Install it, or keep using paper money.');
      return;
    }
    try {
      setConnecting(true);
      const resp = await provider.connect();
      const addr = resp.publicKey.toString();
      onConnected(addr, await fetchSolBalance(addr));
      setStatusMsg(`Connected to ${addr.slice(0, 6)}…${addr.slice(-4)}`);
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'You declined the connection in Phantom.');
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    try {
      await provider?.disconnect();
    } catch {
      // the extension may already be disconnected
    }
    onDisconnected();
    setStatusMsg(null);
  }

  function handleConfirm() {
    if (!pendingSwapToken) return;
    if (!walletAddress) {
      setErrMsg('Connect Phantom first.');
      return;
    }
    // A mainnet swap needs Jupiter's swap transaction signed in Phantom; the prototype only logs the route.
    const sig = `PHM-${walletAddress.slice(0, 4)}…${Date.now().toString(16).slice(-4)}`;
    onRecordPhantomTrade(pendingSwapToken, sig);
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="wallet-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="wallet-title" className="text-[1.65rem]!">
            {pendingSwapToken ? `Buy ${pendingSwapToken.symbol} with your wallet` : 'Phantom wallet'}
          </h2>
          <button type="button" aria-label="Close" onClick={onClose} className="btn btn-icon -mt-1 -mr-2">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-ink-2">
          <strong className="font-semibold text-ink">Never type your recovery phrase into a website.</strong> AegisQuant does not ask for it, and
          your keys stay in the Phantom extension.
        </p>

        <div className="mt-6 border-t border-line pt-5">
          {walletAddress ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">Connected</p>
                <p className="num truncate text-[14px] text-ink-2">{walletAddress}</p>
                <p className="num text-[14px] text-ink-2">
                  {walletBalanceSol !== null ? `${walletBalanceSol.toFixed(4)} SOL` : 'Balance not available right now'}
                </p>
              </div>
              <button type="button" onClick={handleDisconnect} className="btn">
                Disconnect
              </button>
            </div>
          ) : (
            <>
              <p className="text-ink-2">
                {hasPhantom ? 'Phantom is installed in this browser.' : 'Phantom is not installed in this browser. Paper money works without it.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" disabled={connecting} onClick={handleConnect} className="btn btn-ink min-h-[46px]! flex-1">
                  {connecting ? 'Waiting for Phantom…' : 'Connect Phantom'}
                </button>
                {!hasPhantom && (
                  <a href="https://phantom.app/" target="_blank" rel="noreferrer" className="btn min-h-[46px]!">
                    Get Phantom
                  </a>
                )}
              </div>
            </>
          )}
        </div>

        {pendingSwapToken && (
          <div className="mt-6 border-t border-line pt-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="sol-amount" className="block font-semibold">
                  Spend in SOL
                </label>
                <input
                  id="sol-amount"
                  type="number"
                  min="0.01"
                  max="5"
                  step="0.01"
                  value={solAmount}
                  onChange={(e) => setSolAmount(e.target.value)}
                  className="field mt-2"
                />
              </div>
              <div>
                <p className="font-semibold">Exits</p>
                <p className="num mt-2 text-[14px] text-up">
                  Sell at {formatPrice(pendingSwapToken.priceUsd * targetMultiple)}, {targetMultiple === 2 ? '2x' : '1.5x'}
                </p>
                <p className="num text-[14px] text-down">Stop at {formatPrice(pendingSwapToken.priceUsd * 0.85)}, 15% down</p>
              </div>
            </div>
            {quote && (
              <>
                <dl className="facts mt-5">
                  <div>
                    <dt>You get</dt>
                    <dd>{quote.out}</dd>
                  </div>
                  <div>
                    <dt>Price impact</dt>
                    <dd>{quote.impact}</dd>
                  </div>
                </dl>
                <p className="note mt-1">{quote.note}</p>
              </>
            )}
            <button
              type="button"
              disabled={!walletAddress}
              onClick={handleConfirm}
              className={`btn mt-5 min-h-[52px]! w-full text-[15.5px]! ${walletAddress ? 'btn-gold' : ''}`}
            >
              {walletAddress ? `Record ${pendingSwapToken.symbol} swap` : 'Connect Phantom to continue'}
            </button>
            <p className="note mt-2">This prototype records the swap in your trades. It does not send a transaction to Solana.</p>
          </div>
        )}

        {statusMsg && (
          <p role="status" className="mt-4 text-[14px]">
            {statusMsg}
          </p>
        )}
        {errMsg && (
          <p role="alert" className="mt-4 border-l-[3px] border-down pl-3 text-[14px] text-down">
            {errMsg}
          </p>
        )}
      </div>
    </dialog>
  );
}
