import { createContext, useContext } from 'react';
import type { MarketStreamPayload, PortfolioState, TokenSnapshot, TradeRecord } from './types/trading';

export type ExecutionMode = 'SANDBOX' | 'PHANTOM';

export interface AppState {
  market: MarketStreamPayload;
  /** the server's portfolio, with a gate that is still being dragged applied on top */
  portfolio: PortfolioState;
  byMint: Map<string, TokenSnapshot>;
  /** open positions by coin */
  held: Map<string, TradeRecord[]>;
  connected: boolean;
  scheme: 'light' | 'dark';
  executionMode: ExecutionMode;
  walletAddress: string | null;
  /** size of the next buy, shared by the quick-buy buttons and the trade page */
  buyAmount: number;
  setBuyAmount: (usd: number) => void;
  /** coin or trade with a request in flight */
  busy: string | null;
  buy: (token: TokenSnapshot) => void;
  sell: (tradeId: string) => void;
  attack: (mint: string, threat: TokenSnapshot['injectedThreat']) => void;
  updateConfig: (patch: Partial<PortfolioState>) => Promise<void>;
  changeGate: (pct: number) => void;
  resetPaper: () => void;
}

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppContext');
  return ctx;
}
