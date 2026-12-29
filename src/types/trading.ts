export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface AutoLineSegment {
  id: string;
  label: string;
  kind: 'support' | 'resistance' | 'trendline' | 'channel_upper' | 'channel_lower' | 'tp1' | 'tp2' | 'sl' | 'entry';
  x1Index: number;
  y1: number;
  x2Index: number;
  y2: number;
  color: string;
  dashed?: boolean;
}

export interface SecurityCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
  weight: number;
}

export interface AgentVerdict {
  decision: 'YES' | 'NO';
  winProbability: number;
  thresholdPct: number;
  expectedValuePct: number;
  riskRewardRatio: number;
  targetMultiple: 1.5 | 2.0;
  stopLossPct: number;
  verified: boolean;
  rugRiskLevel: 'LOW' | 'MEDIUM' | 'CRITICAL';
  regimeLabel: 'ACCUMULATION' | 'BREAKOUT' | 'CHOP' | 'EXHAUSTION' | 'SPOOF_ALERT';
  monteCarloPValue: number;
  reasons: string[];
  securityChecks: SecurityCheck[];
}

export interface TokenSnapshot {
  mint: string;
  symbol: string;
  name: string;
  pairAddress: string;
  dexId: string;
  imageUrl: string | null;
  priceUsd: number;
  priceChange5m: number;
  priceChange1h: number;
  priceChange24h: number;
  liquidityUsd: number;
  volume24hUsd: number;
  fdvUsd: number;
  buys5m: number;
  sells5m: number;
  makers1h: number;
  ageHours: number;
  verified: boolean;
  injectedThreat: 'NONE' | 'LP_PULL' | 'WASH_SPOOF';
  dataSource: 'DEXSCREENER_LIVE' | 'SIMULATED_FEED';
  candles: Candle[];
  ema20: number[];
  vwap: number[];
  rsi14: number;
  drawnLines: AutoLineSegment[];
  verdict: AgentVerdict;
}

export interface TradeRecord {
  id: string;
  mint: string;
  symbol: string;
  name: string;
  status: 'OPEN' | 'TP_1.5X' | 'TP_2.0X' | 'STOPPED' | 'MANUAL_SELL';
  mode: 'PAPER_AUTO' | 'PAPER_MANUAL' | 'PHANTOM_LIVE';
  entryPrice: number;
  currentPrice: number;
  exitPrice: number | null;
  amountUsd: number;
  pnlUsd: number;
  multiple: number;
  confidenceAtEntry: number;
  targetMultiple: 1.5 | 2.0;
  tp1Price: number;
  tp2Price: number;
  slPrice: number;
  openedAt: number;
  closedAt: number | null;
  txSignature: string;
  sparkline: number[];
  entryReason: string;
}

export interface PortfolioState {
  startingBalanceUsd: number;
  cashUsd: number;
  equityUsd: number;
  realizedPnlUsd: number;
  unrealizedPnlUsd: number;
  winRatePct: number;
  totalTrades: number;
  autoPilotEnabled: boolean;
  confidenceThresholdPct: number;
  defaultTargetMultiple: 1.5 | 2.0;
  tradeSizeUsd: number;
  lastScanAt: number;
  feedMode: 'LIVE_SOLANA' | 'RESILIENT_SIM';
  paused: boolean;
}

export interface AgentEvent {
  id: number;
  t: number;
  kind: 'scan' | 'signal' | 'buy' | 'sell' | 'stop' | 'block' | 'config';
  symbol: string | null;
  mint: string | null;
  text: string;
  /** coin price when it happened */
  price: number | null;
}

export interface EquityPoint {
  t: number;
  equity: number;
}

export interface MarketStreamPayload {
  portfolio: PortfolioState;
  tokens: TokenSnapshot[];
  trades: TradeRecord[];
  events: AgentEvent[];
  equityHistory: EquityPoint[];
  timestamp: number;
}
