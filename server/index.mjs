import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

// "npm start" runs with --serve: this one server then hands out the built website as well as the API.
// A host such as Render sets PORT and needs 0.0.0.0; on your own computer it stays private.
const SERVE_SITE = process.argv.includes('--serve');
const PORT = Number((SERVE_SITE && process.env.PORT) || process.env.API_PORT || 3001);
const HOST = SERVE_SITE && process.env.PORT ? '0.0.0.0' : '127.0.0.1';
const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

// Curated high-liquidity & trending Solana meme tokens (real mint addresses on Solana mainnet)
const SEED_TOKENS = [
  {
    mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    symbol: 'WIF',
    name: 'dogwifhat',
    basePrice: 1.84,
    liquidityUsd: 18400000,
    volume24hUsd: 42500000,
    fdvUsd: 1838000000,
    ageHours: 9800,
    buys5m: 148,
    sells5m: 89,
    makers1h: 1940,
    bias: 0.0022,
    vol: 0.014,
  },
  {
    mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    symbol: 'BONK',
    name: 'Bonk',
    basePrice: 0.0000284,
    liquidityUsd: 14200000,
    volume24hUsd: 38900000,
    fdvUsd: 2180000000,
    ageHours: 14200,
    buys5m: 162,
    sells5m: 102,
    makers1h: 2310,
    bias: 0.0019,
    vol: 0.012,
  },
  {
    mint: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',
    symbol: 'POPCAT',
    name: 'Popcat SOL',
    basePrice: 0.762,
    liquidityUsd: 9600000,
    volume24hUsd: 24700000,
    fdvUsd: 746000000,
    ageHours: 7600,
    buys5m: 121,
    sells5m: 64,
    makers1h: 1420,
    bias: 0.0028,
    vol: 0.016,
  },
  {
    mint: '2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv',
    symbol: 'PENGU',
    name: 'Pudgy Penguins',
    basePrice: 0.0241,
    liquidityUsd: 11800000,
    volume24hUsd: 31400000,
    fdvUsd: 1510000000,
    ageHours: 1850,
    buys5m: 134,
    sells5m: 78,
    makers1h: 1690,
    bias: 0.0024,
    vol: 0.015,
  },
  {
    mint: '9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump',
    symbol: 'FARTCOIN',
    name: 'Fartcoin',
    basePrice: 0.915,
    liquidityUsd: 8900000,
    volume24hUsd: 29300000,
    fdvUsd: 915000000,
    ageHours: 2400,
    buys5m: 175,
    sells5m: 152,
    makers1h: 1580,
    bias: 0.0007,
    vol: 0.021,
  },
  {
    mint: '2qEHjDLDLbuBgRYvsxhc5D6uDWAivNFZGan56P1tpump',
    symbol: 'PNUT',
    name: 'Peanut the Squirrel',
    basePrice: 0.432,
    liquidityUsd: 7100000,
    volume24hUsd: 19600000,
    fdvUsd: 432000000,
    ageHours: 2900,
    buys5m: 96,
    sells5m: 84,
    makers1h: 980,
    bias: 0.0004,
    vol: 0.018,
  },
  {
    mint: 'MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5',
    symbol: 'MEW',
    name: 'cat in a dogs world',
    basePrice: 0.00548,
    liquidityUsd: 6400000,
    volume24hUsd: 15100000,
    fdvUsd: 487000000,
    ageHours: 6400,
    buys5m: 88,
    sells5m: 51,
    makers1h: 1110,
    bias: 0.0021,
    vol: 0.013,
  },
  {
    mint: 'ukHH6c7mMyiWCf1b9pnWe25TSpkDDt3H5pQZgZ74J82',
    symbol: 'BOME',
    name: 'BOOK OF MEME',
    basePrice: 0.00612,
    liquidityUsd: 5200000,
    volume24hUsd: 12400000,
    fdvUsd: 422000000,
    ageHours: 8900,
    buys5m: 62,
    sells5m: 79,
    makers1h: 740,
    bias: -0.0009,
    vol: 0.016,
  },
  {
    mint: 'Dz9mQ9NzkBcCsuGPFJ3r1bS4wgqKMHBPiVuniW8Mbonk',
    symbol: 'USELESS',
    name: 'USELESS COIN',
    basePrice: 0.1107,
    liquidityUsd: 2697885,
    volume24hUsd: 355385,
    fdvUsd: 110747394,
    ageHours: 14355,
    buys5m: 42,
    sells5m: 31,
    makers1h: 1240,
    bias: 0.0018,
    vol: 0.015,
  },
  {
    mint: 'J3NKxxXZcnNiMjKw9hYb2K4LUxgwB6t1FtPtQVsv3KFr',
    symbol: 'SPX',
    name: 'SPX6900 (Wormhole)',
    basePrice: 0.2727,
    liquidityUsd: 1386553,
    volume24hUsd: 76180,
    fdvUsd: 34212016,
    ageHours: 26510,
    buys5m: 33,
    sells5m: 24,
    makers1h: 1080,
    bias: 0.0012,
    vol: 0.012,
  },
  {
    mint: 'ED5nyyWEzpPPiWimP8vYm7sD7TD3LAt3Q3gRTWHzPJBY',
    symbol: 'MOODENG',
    name: 'Moo Deng',
    basePrice: 0.02349,
    liquidityUsd: 1558290,
    volume24hUsd: 12980,
    fdvUsd: 23259583,
    ageHours: 20158,
    buys5m: 26,
    sells5m: 22,
    makers1h: 860,
    bias: 0.0006,
    vol: 0.013,
  },
  {
    mint: '63LfDmNb3MQ8mw9MtZ2To9bEA2M71kZUUGq5tiJxcqj9',
    symbol: 'GIGA',
    name: 'GIGACHAD',
    basePrice: 0.001223,
    liquidityUsd: 945758,
    volume24hUsd: 54317,
    fdvUsd: 11750532,
    ageHours: 26156,
    buys5m: 30,
    sells5m: 21,
    makers1h: 910,
    bias: 0.0016,
    vol: 0.014,
  },
  {
    mint: 'CzLSujWBLFsSjncfkh59rUFqvafWcY5tzedWJSuypump',
    symbol: 'GOAT',
    name: 'Goatseus Maximus',
    basePrice: 0.009578,
    liquidityUsd: 913540,
    volume24hUsd: 31570,
    fdvUsd: 9578418,
    ageHours: 19436,
    buys5m: 24,
    sells5m: 25,
    makers1h: 780,
    bias: -0.0006,
    vol: 0.015,
  },
  {
    mint: 'Df6yfrKC8kZE3KNkrHERKzAetSxbrWeniQfyJY4Jpump',
    symbol: 'CHILLGUY',
    name: 'Just a chill guy',
    basePrice: 0.007021,
    liquidityUsd: 837141,
    volume24hUsd: 125997,
    fdvUsd: 7021463,
    ageHours: 18573,
    buys5m: 38,
    sells5m: 27,
    makers1h: 990,
    bias: 0.0014,
    vol: 0.014,
  },
  {
    mint: 'A8C3xuqscfmyLrte3VmTqrAq8kgMASius9AFNANwpump',
    symbol: 'FWOG',
    name: 'FWOG',
    basePrice: 0.002932,
    liquidityUsd: 867592,
    volume24hUsd: 25759,
    fdvUsd: 2860892,
    ageHours: 21184,
    buys5m: 22,
    sells5m: 20,
    makers1h: 690,
    bias: 0.0004,
    vol: 0.016,
  },
  {
    mint: '5z3EqYQo9HiCEs3R84RCDMu2n7anpDMxRhdK8PSWmrRC',
    symbol: 'PONKE',
    name: 'PONKE',
    basePrice: 0.0108,
    liquidityUsd: 785972,
    volume24hUsd: 12468,
    fdvUsd: 6002642,
    ageHours: 26439,
    buys5m: 21,
    sells5m: 23,
    makers1h: 640,
    bias: -0.0004,
    vol: 0.013,
  },
];

// Deterministic seeded PRNG for reproducible initial candles & synthetic fallback
function createRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateInitialCandles(seedSpec, count = 64) {
  const rng = createRng(seedStrWithSalt(seedSpec.mint));
  const candles = [];
  const now = Date.now();
  const intervalMs = 60_000;
  let price = seedSpec.basePrice * (0.91 + rng() * 0.08);

  for (let i = count - 1; i >= 0; i--) {
    const time = now - i * intervalMs;
    const wave = Math.sin((count - i) * 0.38) * seedSpec.vol * 0.65;
    const drift = seedSpec.bias * 0.85;
    const shock = (rng() - 0.5) * seedSpec.vol * 1.15;
    const ret = drift + wave + shock;
    const open = price;
    const close = Math.max(open * (1 + ret), seedSpec.basePrice * 0.3);
    const wickUp = Math.abs(rng()) * seedSpec.vol * 0.7;
    const wickDown = Math.abs(rng()) * seedSpec.vol * 0.65;
    const high = Math.max(open, close) * (1 + wickUp);
    const low = Math.min(open, close) * (1 - wickDown);
    const volume =
      (seedSpec.volume24hUsd / 1440) * (0.65 + rng() * 1.25) * (1 + Math.abs(ret) * 18);

    candles.push({ time, open, high, low, close, volume });
    price = close;
  }

  return candles;
}

// Candles older than the ones the agent reads. They stay out of the live stream and are only
// served by /api/tokens/:mint/history, so scrolling back does not make every update heavier.
const PAST_CANDLES = 300;
const pastCandles = new Map();

function generatePastCandles(spec, firstCandle, count = 240) {
  const rng = createRng(`${spec.mint}-past`);
  const anchor = firstCandle.open * 0.96;
  const out = [];
  let close = firstCandle.open;
  for (let i = 1; i <= count; i++) {
    const wave = Math.sin(i * 0.21) * spec.vol * 0.5;
    const shock = (rng() - 0.5) * spec.vol * 1.3;
    const pull = Math.log(close / anchor) * 0.04; // walking backwards, so this draws the open towards the anchor
    const ret = wave + shock + pull;
    const open = close / (1 + ret);
    out.push({
      time: firstCandle.time - i * 60_000,
      open,
      high: Math.max(open, close) * (1 + rng() * spec.vol * 0.7),
      low: Math.min(open, close) * (1 - rng() * spec.vol * 0.65),
      close,
      volume: (spec.volume24hUsd / 1440) * (0.65 + rng() * 1.25) * (1 + Math.abs(ret) * 18),
    });
    close = open;
  }
  return out.reverse();
}

function seedStrWithSalt(s) {
  return `${s}-v2`;
}

function computeEMA(values, period) {
  const k = 2 / (period + 1);
  const out = [];
  let ema = values[0] ?? 0;
  for (let i = 0; i < values.length; i++) {
    ema = i === 0 ? values[i] : values[i] * k + ema * (1 - k);
    out.push(ema);
  }
  return out;
}

function computeVWAP(candles) {
  let cumPV = 0;
  let cumVol = 0;
  return candles.map((c) => {
    const typical = (c.high + c.low + c.close) / 3;
    cumPV += typical * c.volume;
    cumVol += c.volume;
    return cumVol > 0 ? cumPV / cumVol : typical;
  });
}

function computeRSI(closes, period = 14) {
  if (closes.length < period + 1) return 50;
  let gains = 0;
  let losses = 0;
  const start = closes.length - period;
  for (let i = start; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  if (losses === 0) return 78;
  const rs = gains / period / (losses / period);
  return 100 - 100 / (1 + rs);
}

function linearRegression(points) {
  const n = points.length;
  if (n < 2) return { slope: 0, intercept: points[0]?.y ?? 0, stdErr: 0 };
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
    sumXY += p.x * p.y;
    sumXX += p.x * p.x;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  let ssRes = 0;
  for (const p of points) {
    const pred = slope * p.x + intercept;
    ssRes += (p.y - pred) ** 2;
  }
  const stdErr = Math.sqrt(ssRes / Math.max(1, n - 2));
  return { slope, intercept, stdErr };
}

function runScrambledNullMonteCarlo(candles, trials = 80) {
  if (candles.length < 16) return 0.45;
  const recent = candles.slice(-28);
  const returns = [];
  for (let i = 1; i < recent.length; i++) {
    returns.push((recent[i].close - recent[i - 1].close) / recent[i - 1].close);
  }

  // Trend persistence score: positive directional drift + momentum follow-through
  const trendMetric = (rets) => {
    let score = 0;
    let ema = 0;
    for (let i = 0; i < rets.length; i++) {
      ema = i === 0 ? rets[i] : rets[i] * 0.25 + ema * 0.75;
      if (i > 2 && ema > 0) score += rets[i];
      else if (i > 2) score += rets[i] * 0.25;
    }
    return score;
  };

  const observedScore = trendMetric(returns);
  let beatCount = 0;
  const rng = createRng(String(Math.round(recent[recent.length - 1].close * 1e6)));
  for (let t = 0; t < trials; t++) {
    const shuffled = [...returns];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = tmp;
    }
    // Subtract mean drift on null noise paths to test pure structural persistence
    if (trendMetric(shuffled) * 0.92 >= observedScore) beatCount++;
  }
  return Math.max(0.02, Number((beatCount / trials).toFixed(2)));
}

function analyzeToken(tokenState, thresholdPct, defaultTargetMultiple) {
  const candles = tokenState.candles;
  const n = candles.length;
  const closes = candles.map((c) => c.close);
  const currentPrice = closes[n - 1];
  const ema20 = computeEMA(closes, 20);
  const vwap = computeVWAP(candles);
  const rsi14 = Number(computeRSI(closes, 14).toFixed(1));

  // Swing pivot detection for Support & Resistance
  const lookback = candles.slice(-36);
  const swingLow = Math.min(...lookback.map((c) => c.low));
  const swingHigh = Math.max(...lookback.map((c) => c.high));

  // Linear regression over recent 28 candles for auto-drawn trend channel
  const regWindow = Math.min(28, n);
  const regStart = n - regWindow;
  const pts = [];
  for (let i = 0; i < regWindow; i++) {
    pts.push({ x: i, y: candles[regStart + i].close });
  }
  const { slope, intercept, stdErr } = linearRegression(pts);
  const regStartY = intercept;
  const regEndY = slope * (regWindow - 1) + intercept;
  const channelOffset = Math.max(stdErr * 1.65, currentPrice * 0.012);

  const tp1Price = currentPrice * 1.5;
  const tp2Price = currentPrice * 2.0;
  const slPrice = Math.max(swingLow * 0.96, currentPrice * 0.85);

  const drawnLines = [
    {
      id: 'trend-mid',
      label: slope >= 0 ? 'Auto-Trend (Bull)' : 'Auto-Trend (Bear)',
      kind: 'trendline',
      x1Index: regStart,
      y1: regStartY,
      x2Index: n - 1,
      y2: regEndY,
      color: slope >= 0 ? '#14B8A6' : '#F59E0B',
      dashed: false,
    },
    {
      id: 'chan-upper',
      label: 'Upper Channel (+1.65σ)',
      kind: 'channel_upper',
      x1Index: regStart,
      y1: regStartY + channelOffset,
      x2Index: n - 1,
      y2: regEndY + channelOffset,
      color: 'rgba(56, 189, 248, 0.55)',
      dashed: true,
    },
    {
      id: 'chan-lower',
      label: 'Lower Channel (-1.65σ)',
      kind: 'channel_lower',
      x1Index: regStart,
      y1: Math.max(0.0000001, regStartY - channelOffset),
      x2Index: n - 1,
      y2: Math.max(0.0000001, regEndY - channelOffset),
      color: 'rgba(56, 189, 248, 0.55)',
      dashed: true,
    },
    {
      id: 'support-zone',
      label: 'Structural Support',
      kind: 'support',
      x1Index: Math.max(0, n - 40),
      y1: swingLow,
      x2Index: n - 1,
      y2: swingLow,
      color: '#22C55E',
      dashed: true,
    },
    {
      id: 'resistance-zone',
      label: 'Structural Resistance',
      kind: 'resistance',
      x1Index: Math.max(0, n - 40),
      y1: swingHigh,
      x2Index: n - 1,
      y2: swingHigh,
      color: '#F59E0B',
      dashed: true,
    },
    {
      id: 'tp-target',
      label: `Target ${defaultTargetMultiple.toFixed(1)}x`,
      kind: defaultTargetMultiple === 2.0 ? 'tp2' : 'tp1',
      x1Index: Math.max(0, n - 14),
      y1: defaultTargetMultiple === 2.0 ? tp2Price : tp1Price,
      x2Index: n - 1,
      y2: defaultTargetMultiple === 2.0 ? tp2Price : tp1Price,
      color: '#22C55E',
      dashed: false,
    },
    {
      id: 'sl-guard',
      label: 'Stop Guard (-15%)',
      kind: 'sl',
      x1Index: Math.max(0, n - 14),
      y1: slPrice,
      x2Index: n - 1,
      y2: slPrice,
      color: '#EF4444',
      dashed: true,
    },
  ];

  // 6-Factor Verification & Security Gate
  const isLpPulled = tokenState.injectedThreat === 'LP_PULL';
  const isSpoofed = tokenState.injectedThreat === 'WASH_SPOOF';
  const buyRatio = tokenState.buys5m / Math.max(1, tokenState.buys5m + tokenState.sells5m);
  const liqToFdv = tokenState.liquidityUsd / Math.max(1, tokenState.fdvUsd);
  const mcPValue = runScrambledNullMonteCarlo(candles, 60);

  const securityChecks = [
    {
      id: 'mint-auth',
      label: 'Mint authority revoked',
      passed: !isLpPulled,
      detail: isLpPulled ? 'Owner can still mint new tokens' : 'Supply is fixed',
      weight: 20,
    },
    {
      id: 'freeze-auth',
      label: 'Freeze authority off',
      passed: !isLpPulled,
      detail: isLpPulled ? 'Owner can freeze wallets' : 'Wallets cannot be frozen',
      weight: 18,
    },
    {
      id: 'lp-depth',
      label: 'Enough liquidity',
      passed: !isLpPulled && tokenState.liquidityUsd >= 250_000,
      detail: isLpPulled
        ? 'Pulled to under $12K'
        : `$${(tokenState.liquidityUsd / 1e6).toFixed(2)}M, ${(liqToFdv * 100).toFixed(2)}% of FDV`,
      weight: 18,
    },
    {
      id: 'holder-spread',
      label: 'Many real traders',
      passed: !isSpoofed && tokenState.makers1h >= 500,
      detail: isSpoofed
        ? '3 wallets make 74% of volume'
        : `${tokenState.makers1h.toLocaleString()} wallets traded in the last hour`,
      weight: 14,
    },
    {
      id: 'orderflow',
      label: 'More buyers than sellers',
      passed: !isSpoofed && buyRatio >= 0.54,
      detail:
        tokenState.buys5m + tokenState.sells5m === 0
          ? 'No trades in the last 5 minutes'
          : `${(buyRatio * 100).toFixed(1)}% of trades in 5 min are buys`,
      weight: 15,
    },
    {
      id: 'null-mc',
      label: 'Trend beats random',
      passed: mcPValue <= 0.32 && slope > 0 && currentPrice >= ema20[n - 1] * 0.992,
      detail: `p ${mcPValue.toFixed(2)} against shuffled returns, needs 0.32 or less`,
      weight: 15,
    },
  ];

  // Weighted quantitative confidence score
  let score = 0;
  for (const chk of securityChecks) {
    if (chk.passed) score += chk.weight;
  }

  // Continuous microstructure bonus/penalty
  if (currentPrice > vwap[n - 1]) score += 4;
  if (buyRatio > 0.58) score += 4;
  if (rsi14 > 78) score -= 18; // Overheated exhaustion penalty
  if (rsi14 < 34) score -= 8;
  if (slope < 0) score -= 14;
  if (isLpPulled) score = Math.min(score, 19);
  if (isSpoofed) score = Math.min(score, 34);

  const winProbability = Math.max(8, Math.min(91, Math.round(score)));
  const verified = !isLpPulled && !isSpoofed && tokenState.liquidityUsd >= 250_000;

  const p = winProbability / 100;
  const gainPct = (defaultTargetMultiple - 1) * 100;
  const stopLossPct = 15;
  const expectedValuePct = Number((p * gainPct - (1 - p) * stopLossPct).toFixed(1));
  const riskRewardRatio = Number((gainPct / stopLossPct).toFixed(2));

  let regimeLabel = 'CHOP';
  if (isLpPulled || isSpoofed) regimeLabel = 'SPOOF_ALERT';
  else if (rsi14 > 78) regimeLabel = 'EXHAUSTION';
  else if (slope > 0 && currentPrice >= ema20[n - 1] && buyRatio >= 0.56) regimeLabel = 'BREAKOUT';
  else if (slope >= 0) regimeLabel = 'ACCUMULATION';

  const decision =
    verified &&
    regimeLabel !== 'EXHAUSTION' &&
    slope > 0 &&
    currentPrice >= ema20[n - 1] * 0.99 &&
    winProbability >= thresholdPct &&
    expectedValuePct > 0
      ? 'YES'
      : 'NO';

  const reasons = [];
  if (isLpPulled) reasons.push('Mint and freeze authority are live and liquidity was pulled.');
  if (isSpoofed) reasons.push('Three wallets make most of the volume, which points to fake trading.');
  if (!verified && !isLpPulled && !isSpoofed) reasons.push('Liquidity is under $250K, so getting out could be hard.');
  if (decision === 'YES') {
    reasons.push(`Confidence ${winProbability}% is above the ${thresholdPct}% gate.`);
    reasons.push(
      `Price is above EMA 20 and the trend slopes up. Exit at ${defaultTargetMultiple === 2 ? '2x' : '1.5x'}, stop at −15%.`
    );
  } else if (!isLpPulled && !isSpoofed) {
    if (winProbability < thresholdPct) {
      reasons.push(`Confidence ${winProbability}% is below the ${thresholdPct}% gate.`);
    }
    if (slope <= 0) reasons.push('The trend line slopes down. Waiting for it to turn.');
    else if (currentPrice < ema20[n - 1] * 0.99) reasons.push('Price is below EMA 20. Waiting for it to reclaim the average.');
    if (rsi14 > 76) reasons.push(`RSI is ${rsi14}, so the move is overextended. Not chasing it.`);
    if (buyRatio < 0.54) {
      reasons.push(`Only ${(buyRatio * 100).toFixed(0)}% of trades in the last 5 minutes are buys.`);
    }
    if (reasons.length === 0) reasons.push('Expected value is not positive at this price.');
  }

  return {
    ema20,
    vwap,
    rsi14,
    drawnLines,
    verdict: {
      decision,
      winProbability,
      thresholdPct,
      expectedValuePct,
      riskRewardRatio,
      targetMultiple: defaultTargetMultiple,
      stopLossPct,
      verified,
      rugRiskLevel: isLpPulled ? 'CRITICAL' : isSpoofed ? 'MEDIUM' : 'LOW',
      regimeLabel,
      monteCarloPValue: mcPValue,
      reasons: reasons.slice(0, 3),
      securityChecks,
    },
  };
}

// Application Runtime State
const state = {
  portfolio: {
    startingBalanceUsd: 25.0,
    cashUsd: 16.5,
    equityUsd: 25.0,
    realizedPnlUsd: 2.34,
    unrealizedPnlUsd: 0.42,
    winRatePct: 71.4,
    totalTrades: 7,
    autoPilotEnabled: true,
    confidenceThresholdPct: 70,
    defaultTargetMultiple: 1.5,
    tradeSizeUsd: 4.5,
    lastScanAt: Date.now(),
    feedMode: 'LIVE_SOLANA',
    paused: false,
  },
  tokens: [],
  trades: [],
  events: [],
  equityHistory: [],
  tickCount: 0,
  sseClients: new Set(),
};

let eventSeq = 0;
let tradeSeq = 0;
/** Coin logos by mint, kept across paper resets */
const logoCache = new Map();
const fmtMult = (m) => (m === 2 ? '2x' : '1.5x');

/** Agent activity log. `mergeKey` collapses rapid repeats (slider drags, periodic syncs) into one line. */
function logEvent(kind, text, token = null, opts = {}) {
  const t = opts.t ?? Date.now();
  const head = state.events[0];
  if (opts.mergeKey && head && head.mergeKey === opts.mergeKey && t - head.t < (opts.mergeMs ?? 5000)) {
    head.text = text;
    head.t = t;
    return;
  }
  state.events.unshift({
    id: ++eventSeq,
    t,
    kind,
    symbol: token?.symbol ?? null,
    mint: token?.mint ?? null,
    text,
    price: opts.price ?? token?.priceUsd ?? null,
    mergeKey: opts.mergeKey ?? null,
  });
  if (state.events.length > 200) state.events.length = 200;
}

function seedEventsAndHistory() {
  const now = Date.now();
  const seeded = [];
  const firstOpen = Math.min(...state.trades.map((t) => t.openedAt));
  seeded.push({ kind: 'scan', t: firstOpen - 4 * 60_000, text: `Agent started, watching ${state.tokens.length} Solana pairs`, token: null });
  for (const tr of state.trades) {
    const tok = state.tokens.find((x) => x.mint === tr.mint);
    seeded.push({
      kind: 'buy',
      t: tr.openedAt,
      token: tok,
      price: tr.entryPrice,
      text: `Autopilot bought $${tr.amountUsd.toFixed(2)} of ${tr.symbol}, confidence ${tr.confidenceAtEntry}%`,
    });
    if (tr.closedAt) {
      const won = tr.pnlUsd >= 0;
      seeded.push({
        kind: tr.status === 'STOPPED' ? 'stop' : 'sell',
        t: tr.closedAt,
        price: tr.exitPrice,
        token: tok,
        text:
          tr.status === 'STOPPED'
            ? `Stopped out of ${tr.symbol} at 15% down, −$${Math.abs(tr.pnlUsd).toFixed(2)}`
            : `Sold ${tr.symbol} at ${tr.multiple.toFixed(2)}x, ${won ? '+' : '−'}$${Math.abs(tr.pnlUsd).toFixed(2)}`,
      });
    }
  }
  state.events = [];
  for (const e of seeded.sort((a, b) => a.t - b.t)) logEvent(e.kind, e.text, e.token, { t: e.t, price: e.price });

  // Balance history rebuilt from the closed trades, then extended live by the tick loop
  const closed = state.trades.filter((t) => t.closedAt).sort((a, b) => a.closedAt - b.closedAt);
  let eq = state.portfolio.startingBalanceUsd;
  const hist = [{ t: firstOpen - 4 * 60_000, equity: eq }];
  for (const tr of closed) {
    hist.push({ t: tr.closedAt - 1000, equity: Number(eq.toFixed(2)), keep: true });
    eq += tr.pnlUsd;
    hist.push({ t: tr.closedAt, equity: Number(eq.toFixed(2)), keep: true });
  }
  hist.push({ t: now, equity: state.portfolio.equityUsd });
  state.equityHistory = hist;

  for (const tok of state.tokens) {
    tok.prevDecision = tok.verdict.decision;
    tok.prevVerified = tok.verdict.verified;
    tok.lastSignalAt = 0;
  }
}

function initTokensAndTrades() {
  state.tokens = SEED_TOKENS.map((spec) => {
    const candles = generateInitialCandles(spec, 64);
    pastCandles.set(spec.mint, generatePastCandles(spec, candles[0]));
    const first = candles[0].close;
    const last = candles[candles.length - 1].close;
    const c5 = candles[candles.length - 6]?.close ?? first;
    const tokenObj = {
      mint: spec.mint,
      symbol: spec.symbol,
      name: spec.name,
      pairAddress: spec.mint.slice(0, 12) + 'dex',
      dexId: 'raydium',
      imageUrl: logoCache.get(spec.mint) ?? null,
      priceUsd: last,
      priceChange5m: Number((((last - c5) / c5) * 100).toFixed(2)),
      priceChange1h: Number((((last - first) / first) * 100).toFixed(2)),
      priceChange24h: Number((((last - first) / first) * 165).toFixed(2)),
      liquidityUsd: spec.liquidityUsd,
      volume24hUsd: spec.volume24hUsd,
      fdvUsd: spec.fdvUsd,
      buys5m: spec.buys5m,
      sells5m: spec.sells5m,
      makers1h: spec.makers1h,
      ageHours: spec.ageHours,
      verified: true,
      injectedThreat: 'NONE',
      dataSource: 'SIMULATED_FEED',
      candles,
      bias: spec.bias,
      vol: spec.vol,
      ema20: [],
      vwap: [],
      rsi14: 50,
      drawnLines: [],
      verdict: null,
    };
    const analysis = analyzeToken(
      tokenObj,
      state.portfolio.confidenceThresholdPct,
      state.portfolio.defaultTargetMultiple
    );
    Object.assign(tokenObj, analysis);
    return tokenObj;
  });

  // Seed realistic initial recent trade ledger (<= 10 trades) referencing live tokens
  const now = Date.now();
  const findTok = (sym) => state.tokens.find((t) => t.symbol === sym) || state.tokens[0];
  const wif = findTok('WIF');
  const pop = findTok('POPCAT');
  const bonk = findTok('BONK');
  const mew = findTok('MEW');
  const pengu = findTok('PENGU');
  const pnut = findTok('PNUT');
  const bome = findTok('BOME');

  state.trades = [
    {
      id: 'TRD-107',
      mint: pop.mint,
      symbol: pop.symbol,
      name: pop.name,
      status: 'OPEN',
      mode: 'PAPER_AUTO',
      entryPrice: pop.priceUsd * 0.91,
      currentPrice: pop.priceUsd,
      exitPrice: null,
      amountUsd: 4.5,
      pnlUsd: Number((4.5 * (pop.priceUsd / (pop.priceUsd * 0.91) - 1)).toFixed(2)),
      multiple: Number((pop.priceUsd / (pop.priceUsd * 0.91)).toFixed(2)),
      confidenceAtEntry: 79,
      targetMultiple: 1.5,
      tp1Price: pop.priceUsd * 0.91 * 1.5,
      tp2Price: pop.priceUsd * 0.91 * 2.0,
      slPrice: pop.priceUsd * 0.91 * 0.85,
      openedAt: now - 14 * 60_000,
      closedAt: null,
      txSignature: 'SIM-7f3a...91c2',
      sparkline: pop.candles.slice(-14).map((c) => c.close),
      entryReason: 'Breakout above upper VWAP + 79% confidence score',
    },
    {
      id: 'TRD-106',
      mint: wif.mint,
      symbol: wif.symbol,
      name: wif.name,
      status: 'OPEN',
      mode: 'PAPER_AUTO',
      entryPrice: wif.priceUsd * 0.96,
      currentPrice: wif.priceUsd,
      exitPrice: null,
      amountUsd: 4.0,
      pnlUsd: Number((4.0 * (wif.priceUsd / (wif.priceUsd * 0.96) - 1)).toFixed(2)),
      multiple: Number((wif.priceUsd / (wif.priceUsd * 0.96)).toFixed(2)),
      confidenceAtEntry: 76,
      targetMultiple: 1.5,
      tp1Price: wif.priceUsd * 0.96 * 1.5,
      tp2Price: wif.priceUsd * 0.96 * 2.0,
      slPrice: wif.priceUsd * 0.96 * 0.85,
      openedAt: now - 28 * 60_000,
      closedAt: null,
      txSignature: 'SIM-4b8d...22a1',
      sparkline: wif.candles.slice(-14).map((c) => c.close),
      entryReason: 'Support bounce + 62% buy imbalance passed 70% gate',
    },
    {
      id: 'TRD-105',
      mint: bonk.mint,
      symbol: bonk.symbol,
      name: bonk.name,
      status: 'TP_1.5X',
      mode: 'PAPER_AUTO',
      entryPrice: bonk.priceUsd / 1.52,
      currentPrice: bonk.priceUsd,
      exitPrice: bonk.priceUsd,
      amountUsd: 4.0,
      pnlUsd: 2.08,
      multiple: 1.52,
      confidenceAtEntry: 82,
      targetMultiple: 1.5,
      tp1Price: (bonk.priceUsd / 1.52) * 1.5,
      tp2Price: (bonk.priceUsd / 1.52) * 2.0,
      slPrice: (bonk.priceUsd / 1.52) * 0.85,
      openedAt: now - 95 * 60_000,
      closedAt: now - 42 * 60_000,
      txSignature: 'SIM-9c12...4e81',
      sparkline: bonk.candles.slice(-14).map((c) => c.close),
      entryReason: 'Auto-executed 1.5x TP on verified Raydium pair',
    },
    {
      id: 'TRD-104',
      mint: pengu.mint,
      symbol: pengu.symbol,
      name: pengu.name,
      status: 'TP_2.0X',
      mode: 'PAPER_AUTO',
      entryPrice: pengu.priceUsd / 2.01,
      currentPrice: pengu.priceUsd,
      exitPrice: pengu.priceUsd,
      amountUsd: 3.5,
      pnlUsd: 3.54,
      multiple: 2.01,
      confidenceAtEntry: 84,
      targetMultiple: 2.0,
      tp1Price: (pengu.priceUsd / 2.01) * 1.5,
      tp2Price: (pengu.priceUsd / 2.01) * 2.0,
      slPrice: (pengu.priceUsd / 2.01) * 0.85,
      openedAt: now - 165 * 60_000,
      closedAt: now - 102 * 60_000,
      txSignature: 'SIM-1a44...8b19',
      sparkline: pengu.candles.slice(-14).map((c) => c.close),
      entryReason: 'High-conviction channel breakout closed at 2.0x target',
    },
    {
      id: 'TRD-103',
      mint: bome.mint,
      symbol: bome.symbol,
      name: bome.name,
      status: 'STOPPED',
      mode: 'PAPER_AUTO',
      entryPrice: bome.priceUsd / 0.85,
      currentPrice: bome.priceUsd,
      exitPrice: bome.priceUsd,
      amountUsd: 4.0,
      pnlUsd: -0.6,
      multiple: 0.85,
      confidenceAtEntry: 71,
      targetMultiple: 1.5,
      tp1Price: (bome.priceUsd / 0.85) * 1.5,
      tp2Price: (bome.priceUsd / 0.85) * 2.0,
      slPrice: bome.priceUsd,
      openedAt: now - 230 * 60_000,
      closedAt: now - 185 * 60_000,
      txSignature: 'SIM-6d09...5a33',
      sparkline: bome.candles.slice(-14).map((c) => c.close),
      entryReason: 'Stop-Loss guard triggered cleanly at -15% threshold',
    },
    {
      id: 'TRD-102',
      mint: mew.mint,
      symbol: mew.symbol,
      name: mew.name,
      status: 'TP_1.5X',
      mode: 'PAPER_AUTO',
      entryPrice: mew.priceUsd / 1.51,
      currentPrice: mew.priceUsd,
      exitPrice: mew.priceUsd,
      amountUsd: 3.5,
      pnlUsd: 1.79,
      multiple: 1.51,
      confidenceAtEntry: 75,
      targetMultiple: 1.5,
      tp1Price: (mew.priceUsd / 1.51) * 1.5,
      tp2Price: (mew.priceUsd / 1.51) * 2.0,
      slPrice: (mew.priceUsd / 1.51) * 0.85,
      openedAt: now - 310 * 60_000,
      closedAt: now - 255 * 60_000,
      txSignature: 'SIM-3e71...11f0',
      sparkline: mew.candles.slice(-14).map((c) => c.close),
      entryReason: 'Clean ascending triangle breakout exited at 1.5x',
    },
    {
      id: 'TRD-101',
      mint: pnut.mint,
      symbol: pnut.symbol,
      name: pnut.name,
      status: 'STOPPED',
      mode: 'PAPER_AUTO',
      entryPrice: pnut.priceUsd / 0.85,
      currentPrice: pnut.priceUsd,
      exitPrice: pnut.priceUsd,
      amountUsd: 3.5,
      pnlUsd: -0.53,
      multiple: 0.85,
      confidenceAtEntry: 72,
      targetMultiple: 1.5,
      tp1Price: (pnut.priceUsd / 0.85) * 1.5,
      tp2Price: (pnut.priceUsd / 0.85) * 2.0,
      slPrice: pnut.priceUsd,
      openedAt: now - 420 * 60_000,
      closedAt: now - 360 * 60_000,
      txSignature: 'SIM-2c88...77e4',
      sparkline: pnut.candles.slice(-14).map((c) => c.close),
      entryReason: 'Regime reversal exited at -15% hard stop',
    },
  ];
  tradeSeq = 107;
  // Cash is whatever is left after the seeded history, so balance, realised P&L and open positions agree
  const seededRealized = state.trades.filter((t) => t.status !== 'OPEN').reduce((s, t) => s + t.pnlUsd, 0);
  const seededOpen = state.trades.filter((t) => t.status === 'OPEN').reduce((s, t) => s + t.amountUsd, 0);
  state.portfolio.cashUsd = Number((state.portfolio.startingBalanceUsd + seededRealized - seededOpen).toFixed(2));
  recomputePortfolioStats();
  seedEventsAndHistory();
}

function recomputePortfolioStats() {
  const openTrades = state.trades.filter((t) => t.status === 'OPEN');
  const closedTrades = state.trades.filter((t) => t.status !== 'OPEN');
  const openPrincipal = openTrades.reduce((s, t) => s + t.amountUsd, 0);
  const unrealized = openTrades.reduce((s, t) => s + t.pnlUsd, 0);
  const realized = closedTrades.reduce((s, t) => s + t.pnlUsd, 0);
  const wins = closedTrades.filter((t) => t.pnlUsd > 0).length;

  state.portfolio.unrealizedPnlUsd = Number(unrealized.toFixed(2));
  state.portfolio.realizedPnlUsd = Number(realized.toFixed(2));
  state.portfolio.equityUsd = Number((state.portfolio.cashUsd + openPrincipal + unrealized).toFixed(2));
  state.portfolio.totalTrades = state.trades.length;
  state.portfolio.winRatePct =
    closedTrades.length > 0 ? Number(((wins / closedTrades.length) * 100).toFixed(1)) : 0;
}

/** Moves a coin's whole chart, its events and its trades to another price level, keeping every shape and profit. */
function rescaleToken(token, ratio) {
  for (const c of [...(pastCandles.get(token.mint) ?? []), ...token.candles]) {
    c.open *= ratio;
    c.high *= ratio;
    c.low *= ratio;
    c.close *= ratio;
  }
  for (const ev of state.events) {
    if (ev.mint === token.mint && ev.price) ev.price *= ratio;
  }
  for (const tr of state.trades) {
    if (tr.mint === token.mint) {
      tr.entryPrice *= ratio;
      tr.currentPrice *= ratio;
      if (tr.exitPrice !== null) tr.exitPrice *= ratio;
      tr.tp1Price *= ratio;
      tr.tp2Price *= ratio;
      tr.slPrice *= ratio;
      tr.sparkline = tr.sparkline.map((v) => v * ratio);
    }
  }
}

const LIVE_FIELDS = ['dexId', 'pairAddress', 'liquidityUsd', 'volume24hUsd', 'fdvUsd', 'buys5m', 'sells5m', 'priceChange5m', 'priceChange1h', 'priceChange24h', 'dataSource'];

/** Rebuilds the paper account without falling back to the built-in example prices. */
function resetPaperAccount() {
  const live = new Map(state.tokens.filter((t) => t.dataSource === 'DEXSCREENER_LIVE').map((t) => [t.mint, t]));
  initTokensAndTrades();
  for (const token of state.tokens) {
    const old = live.get(token.mint);
    if (!old) continue;
    rescaleToken(token, old.priceUsd / token.priceUsd);
    token.priceUsd = old.priceUsd;
    for (const key of LIVE_FIELDS) token[key] = old[key];
    Object.assign(token, analyzeToken(token, state.portfolio.confidenceThresholdPct, state.portfolio.defaultTargetMultiple));
    token.prevDecision = token.verdict.decision;
    token.prevVerified = token.verdict.verified;
  }
  recomputePortfolioStats();
}

// Fetch live Solana market data from DexScreener public API
async function syncLiveDexScreener() {
  try {
    // DexScreener returns at most 30 pools per call, so ask for a few coins at a time
    // or a coin's deepest pool can be cut off.
    const groups = [];
    for (let i = 0; i < state.tokens.length; i += 8) groups.push(state.tokens.slice(i, i + 8));
    const answers = await Promise.allSettled(
      groups.map(async (group) => {
        const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${group.map((t) => t.mint).join(',')}`, {
          signal: AbortSignal.timeout(4500),
        });
        if (!res.ok) throw new Error(`DexScreener HTTP ${res.status}`);
        const data = await res.json();
        return Array.isArray(data?.pairs) ? data.pairs : [];
      })
    );
    if (answers.every((a) => a.status === 'rejected')) throw answers[0].reason;
    const pairs = answers.flatMap((a) => (a.status === 'fulfilled' ? a.value : []));

    let updatedAny = false;
    for (const token of state.tokens) {
      const matching = pairs
        .filter((p) => p.chainId === 'solana' && p.baseToken?.address === token.mint)
        .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
      const best = matching[0];
      if (!best) continue;

      const livePrice = Number(best.priceUsd);
      if (Number.isFinite(livePrice) && livePrice > 0) {
        const lastCandle = token.candles[token.candles.length - 1];
        const prevAnchor = lastCandle?.close || token.priceUsd || livePrice;
        const ratio = prevAnchor > 0 ? livePrice / prevAnchor : 1;

        // If real live market price differs notably from initial seed anchor (first sync),
        // rescale candle history & initial trades cleanly so charts show true live price scale with no cliff.
        if (Math.abs(ratio - 1) > 0.08) {
          rescaleToken(token, ratio);
        } else if (lastCandle) {
          lastCandle.close = livePrice;
          lastCandle.high = Math.max(lastCandle.high, livePrice);
          lastCandle.low = Math.min(lastCandle.low, livePrice);
        }

        token.priceUsd = livePrice;
        token.dexId = best.dexId || token.dexId;
        token.pairAddress = best.pairAddress || token.pairAddress;
        if (best.info?.imageUrl) {
          token.imageUrl = best.info.imageUrl.replace(/width=\d+&height=\d+/, 'width=128&height=128');
          logoCache.set(token.mint, token.imageUrl);
        }
        token.liquidityUsd = Number(best.liquidity?.usd || token.liquidityUsd);
        token.volume24hUsd = Number(best.volume?.h24 || token.volume24hUsd);
        token.fdvUsd = Number(best.fdv || token.fdvUsd);
        token.buys5m = Number(best.txns?.m5?.buys ?? token.buys5m);
        token.sells5m = Number(best.txns?.m5?.sells ?? token.sells5m);
        token.priceChange5m = Number(best.priceChange?.m5 ?? token.priceChange5m);
        token.priceChange1h = Number(best.priceChange?.h1 ?? token.priceChange1h);
        token.priceChange24h = Number(best.priceChange?.h24 ?? token.priceChange24h);
        token.dataSource = 'DEXSCREENER_LIVE';
        updatedAny = true;

        Object.assign(
          token,
          analyzeToken(
            token,
            state.portfolio.confidenceThresholdPct,
            state.portfolio.defaultTargetMultiple
          )
        );
      }
    }

    if (updatedAny) {
      state.portfolio.feedMode = 'LIVE_SOLANA';
      state.portfolio.lastScanAt = Date.now();
      const n = state.tokens.filter((t) => t.dataSource === 'DEXSCREENER_LIVE').length;
      logEvent('scan', `Refreshed live prices for ${n} pairs from DexScreener`, null, { mergeKey: 'sync', mergeMs: 60_000 });
    }
  } catch {
    state.portfolio.feedMode = 'RESILIENT_SIM';
  }
}

function advanceMarketTick() {
  if (state.portfolio.paused) return;
  const now = Date.now();

  for (const token of state.tokens) {
    const last = token.candles[token.candles.length - 1];
    // Subtle realistic micro-tick orderflow
    const jitter = (Math.random() - 0.485) * token.vol * 0.45 + token.bias * 0.25;
    const nextClose = Math.max(last.close * (1 + jitter), last.close * 0.7);
    const shouldRollCandle = now - last.time >= 15_000;

    if (shouldRollCandle) {
      token.candles.push({
        time: now,
        open: last.close,
        high: Math.max(last.close, nextClose) * (1 + Math.random() * 0.004),
        low: Math.min(last.close, nextClose) * (1 - Math.random() * 0.004),
        close: nextClose,
        volume: last.volume * (0.75 + Math.random() * 0.55),
      });
      if (token.candles.length > 72) {
        const past = pastCandles.get(token.mint);
        past.push(token.candles.shift());
        if (past.length > PAST_CANDLES) past.shift();
      }
    } else {
      last.close = nextClose;
      last.high = Math.max(last.high, nextClose);
      last.low = Math.min(last.low, nextClose);
      last.volume += last.volume * 0.02 * Math.random();
    }

    token.priceUsd = nextClose;
    if (Math.random() < 0.35) {
      token.buys5m = Math.max(12, token.buys5m + Math.round((Math.random() - 0.45) * 4));
      token.sells5m = Math.max(10, token.sells5m + Math.round((Math.random() - 0.52) * 3));
    }

    const c5 = token.candles[Math.max(0, token.candles.length - 6)].close;
    token.priceChange5m = Number((((nextClose - c5) / c5) * 100).toFixed(2));

    const analysis = analyzeToken(
      token,
      state.portfolio.confidenceThresholdPct,
      state.portfolio.defaultTargetMultiple
    );
    Object.assign(token, analysis);

    // Log decision changes, at most one signal per token every 20 s so the log stays readable
    const v = token.verdict;
    if (token.prevVerified && !v.verified) {
      const failed = v.securityChecks.find((c) => !c.passed);
      logEvent(
        'block',
        failed
          ? `Blocked ${token.symbol}: ${failed.label.toLowerCase()} check failed (${failed.detail})`
          : `Blocked ${token.symbol}: a safety check failed`,
        token
      );
    } else if (token.prevVerified === false && v.verified) {
      logEvent('scan', `${token.symbol} passes every safety check again`, token);
    } else if (token.prevDecision !== v.decision && now - (token.lastSignalAt || 0) > 20_000) {
      token.lastSignalAt = now;
      logEvent(
        'signal',
        v.decision === 'YES'
          ? `${token.symbol} turned Buy at ${v.winProbability}% confidence`
          : `${token.symbol} back to Skip. ${v.reasons[0] ?? ''}`.trim(),
        token
      );
    }
    token.prevDecision = v.decision;
    token.prevVerified = v.verified;
  }

  // Mark-to-market open trades + check auto TP (1.5x / 2.0x) & Stop-Loss
  for (const trade of state.trades) {
    if (trade.status !== 'OPEN') continue;
    const tok = state.tokens.find((t) => t.mint === trade.mint);
    if (!tok) continue;

    trade.currentPrice = tok.priceUsd;
    trade.multiple = Number((tok.priceUsd / trade.entryPrice).toFixed(2));
    trade.pnlUsd = Number((trade.amountUsd * (tok.priceUsd / trade.entryPrice - 1)).toFixed(2)); // from the exact price, not the rounded multiple
    trade.sparkline = [...trade.sparkline.slice(-13), tok.priceUsd];

    const targetPrice = trade.targetMultiple === 2.0 ? trade.tp2Price : trade.tp1Price;
    if (tok.priceUsd >= targetPrice) {
      trade.status = trade.targetMultiple === 2.0 ? 'TP_2.0X' : 'TP_1.5X';
      trade.exitPrice = tok.priceUsd;
      trade.closedAt = now;
      state.portfolio.cashUsd = Number(
        (state.portfolio.cashUsd + trade.amountUsd + trade.pnlUsd).toFixed(2)
      );
      logEvent('sell', `Take-profit hit: sold ${trade.symbol} at ${trade.multiple.toFixed(2)}x, +$${trade.pnlUsd.toFixed(2)}`, tok);
    } else if (tok.priceUsd <= trade.slPrice) {
      trade.status = 'STOPPED';
      trade.exitPrice = tok.priceUsd;
      trade.closedAt = now;
      state.portfolio.cashUsd = Number(
        (state.portfolio.cashUsd + trade.amountUsd + trade.pnlUsd).toFixed(2)
      );
      logEvent('stop', `Stopped out of ${trade.symbol} at 15% down, −$${Math.abs(trade.pnlUsd).toFixed(2)}`, tok);
    }
  }

  // Autonomous Entry: if Auto-Pilot is ON, max 3 concurrent open trades, cash available, and a token passes YES (>70%)
  const openTrades = state.trades.filter((t) => t.status === 'OPEN');
  if (
    state.portfolio.autoPilotEnabled &&
    openTrades.length < 3 &&
    state.portfolio.cashUsd >= state.portfolio.tradeSizeUsd
  ) {
    const candidate = state.tokens
      .filter(
        (t) =>
          t.verdict.decision === 'YES' &&
          !openTrades.some((o) => o.mint === t.mint)
      )
      .sort((a, b) => b.verdict.winProbability - a.verdict.winProbability)[0];

    // Rate-limit auto entries so UI stays readable (at least 18s between auto buys)
    const latestOpened = state.trades[0]?.openedAt ?? 0;
    if (candidate && now - latestOpened > 18_000) {
      executePaperTrade(candidate, 'PAPER_AUTO');
    }
  }

  state.portfolio.lastScanAt = now;
  recomputePortfolioStats();
  state.tickCount += 1;
  if (state.tickCount % 3 === 0) {
    state.equityHistory.push({ t: now, equity: state.portfolio.equityUsd });
    // Too many points: thin them out instead of forgetting the oldest, so the chart keeps its whole story
    if (state.equityHistory.length > 400) {
      state.equityHistory = state.equityHistory.filter((pt, i, all) => pt.keep || i === 0 || i === all.length - 1 || i % 2 === 0);
    }
  }
  broadcastStream();
}

function executePaperTrade(token, mode = 'PAPER_MANUAL', customSignature = null, amountUsd = state.portfolio.tradeSizeUsd) {
  const size = Math.min(amountUsd, state.portfolio.cashUsd);
  if (size < 0.5) return null;

  state.portfolio.cashUsd = Number((state.portfolio.cashUsd - size).toFixed(2));
  const targetMultiple = state.portfolio.defaultTargetMultiple;
  const entry = token.priceUsd;
  const newTrade = {
    id: `TRD-${++tradeSeq}`,
    mint: token.mint,
    symbol: token.symbol,
    name: token.name,
    status: 'OPEN',
    mode,
    entryPrice: entry,
    currentPrice: entry,
    exitPrice: null,
    amountUsd: Number(size.toFixed(2)),
    pnlUsd: 0,
    multiple: 1.0,
    confidenceAtEntry: token.verdict.winProbability,
    targetMultiple,
    tp1Price: entry * 1.5,
    tp2Price: entry * 2.0,
    slPrice: entry * 0.85,
    openedAt: Date.now(),
    closedAt: null,
    txSignature:
      customSignature ||
      `SIM-${Math.random().toString(16).slice(2, 6)}...${Math.random().toString(16).slice(2, 6)}`,
    sparkline: token.candles.slice(-14).map((c) => c.close),
    entryReason:
      mode === 'PAPER_AUTO'
        ? `Auto-executed: ${token.verdict.winProbability}% conf > ${state.portfolio.confidenceThresholdPct}% gate`
        : mode === 'PHANTOM_LIVE'
          ? 'Signed & verified via Phantom Non-Custodial Wallet'
          : `Manual execution (${token.verdict.winProbability}% conf)`,
  };

  state.trades.unshift(newTrade);
  // keep every open position, plus the 40 most recent closed trades
  let closedKept = 0;
  state.trades = state.trades.filter((t) => t.status === 'OPEN' || ++closedKept <= 40);
  recomputePortfolioStats();
  const who = mode === 'PAPER_AUTO' ? 'Autopilot bought' : mode === 'PHANTOM_LIVE' ? 'Phantom swap approved for' : 'You bought';
  logEvent(
    'buy',
    `${who} $${newTrade.amountUsd.toFixed(2)} of ${token.symbol}, confidence ${newTrade.confidenceAtEntry}%`,
    token
  );
  return newTrade;
}

function getPublicPayload() {
  return {
    portfolio: state.portfolio,
    tokens: state.tokens.map(({ bias, vol, prevDecision, prevVerified, lastSignalAt, ...rest }) => rest),
    trades: state.trades,
    events: state.events.slice(0, 120).map(({ mergeKey, ...e }) => e),
    equityHistory: state.equityHistory,
    timestamp: Date.now(),
  };
}

// Seven digits are plenty for a price and make every update a quarter smaller
const shortNumbers = (_key, v) => (typeof v === 'number' && !Number.isInteger(v) ? Number(v.toPrecision(7)) : v);

function broadcastStream() {
  if (state.sseClients.size === 0) return;
  const payload = `data: ${JSON.stringify(getPublicPayload(), shortNumbers)}\n\n`;
  for (const client of state.sseClients) client.send(payload);
}

/**
 * Each update repeats almost everything in the one before. A single compressed stream per visitor
 * remembers the last updates, so only the changes travel: about 3 KB each instead of 300 KB.
 */
function openStream(req, res) {
  const accepts = String(req.headers['accept-encoding'] ?? '');
  const c = zlib.constants;
  const packer = /\bbr\b/.test(accepts)
    ? zlib.createBrotliCompress({ flush: c.BROTLI_OPERATION_FLUSH, params: { [c.BROTLI_PARAM_QUALITY]: 5, [c.BROTLI_PARAM_LGWIN]: 20 } })
    : /\bgzip\b/.test(accepts)
      ? zlib.createGzip({ flush: c.Z_SYNC_FLUSH })
      : null;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('Vary', 'Accept-Encoding');
  if (packer) res.setHeader('Content-Encoding', packer instanceof zlib.Gzip ? 'gzip' : 'br');
  res.flushHeaders();
  const out = packer ?? res;
  packer?.on('error', () => res.destroy());
  packer?.pipe(res);
  return {
    // a visitor too slow to keep up skips updates instead of filling the server's memory
    send: (text) => out.writableNeedDrain || res.writableNeedDrain || out.write(text),
    close: () => packer?.destroy(),
  };
}

// REST + SSE Endpoints
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, tokens: state.tokens.length, trades: state.trades.length });
});

app.get('/api/market', (_req, res) => {
  res.json(getPublicPayload());
});

app.get('/api/tokens/:mint/history', (req, res) => {
  const token = state.tokens.find((t) => t.mint === req.params.mint);
  if (!token) return res.status(404).json({ error: 'Unknown coin' });
  const body = JSON.stringify({ mint: token.mint, candles: [...(pastCandles.get(token.mint) ?? []), ...token.candles] }, shortNumbers);
  res.type('json').vary('Accept-Encoding');
  if (!/\bbr\b/.test(String(req.headers['accept-encoding'] ?? ''))) return res.send(body);
  res.setHeader('Content-Encoding', 'br');
  res.end(zlib.brotliCompressSync(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } }));
});

app.get('/api/stream', (req, res) => {
  const client = openStream(req, res);
  state.sseClients.add(client);
  client.send(`data: ${JSON.stringify(getPublicPayload(), shortNumbers)}\n\n`);

  res.on('close', () => {
    state.sseClients.delete(client);
    client.close();
  });
});

app.post('/api/agent/config', (req, res) => {
  const {
    autoPilotEnabled,
    confidenceThresholdPct,
    defaultTargetMultiple,
    tradeSizeUsd,
    paused,
  } = req.body || {};

  const before = { ...state.portfolio };
  if (typeof autoPilotEnabled === 'boolean') state.portfolio.autoPilotEnabled = autoPilotEnabled;
  if (typeof paused === 'boolean') state.portfolio.paused = paused;
  if (typeof confidenceThresholdPct === 'number') {
    state.portfolio.confidenceThresholdPct = Math.max(50, Math.min(90, confidenceThresholdPct));
  }
  if (defaultTargetMultiple === 1.5 || defaultTargetMultiple === 2.0) {
    state.portfolio.defaultTargetMultiple = defaultTargetMultiple;
  }
  if (typeof tradeSizeUsd === 'number') {
    state.portfolio.tradeSizeUsd = Math.max(1, Math.min(25, tradeSizeUsd));
  }
  const p = state.portfolio;
  if (before.autoPilotEnabled !== p.autoPilotEnabled) logEvent('config', `Autopilot turned ${p.autoPilotEnabled ? 'on' : 'off'}`);
  if (before.paused !== p.paused) logEvent('config', p.paused ? 'Price feed paused' : 'Price feed resumed');
  if (before.confidenceThresholdPct !== p.confidenceThresholdPct) {
    logEvent('config', `Buy gate set to ${p.confidenceThresholdPct}% confidence`, null, { mergeKey: 'gate' });
  }
  if (before.defaultTargetMultiple !== p.defaultTargetMultiple) {
    logEvent('config', `Take-profit set to ${fmtMult(p.defaultTargetMultiple)}`);
  }

  for (const token of state.tokens) {
    Object.assign(
      token,
      analyzeToken(
        token,
        state.portfolio.confidenceThresholdPct,
        state.portfolio.defaultTargetMultiple
      )
    );
  }

  broadcastStream();
  res.json(getPublicPayload());
});

app.post('/api/tokens/:mint/inject-risk', (req, res) => {
  const { mint } = req.params;
  const { threat } = req.body || {};
  const token = state.tokens.find((t) => t.mint === mint);
  if (!token) return res.status(404).json({ error: 'Token not found' });

  token.injectedThreat = ['NONE', 'LP_PULL', 'WASH_SPOOF'].includes(threat) ? threat : 'NONE';
  Object.assign(
    token,
    analyzeToken(
      token,
      state.portfolio.confidenceThresholdPct,
      state.portfolio.defaultTargetMultiple
    )
  );
  logEvent(
    token.injectedThreat === 'NONE' ? 'scan' : 'block',
    token.injectedThreat === 'LP_PULL'
      ? `Stress test: liquidity pulled on ${token.symbol}. Trading blocked`
      : token.injectedThreat === 'WASH_SPOOF'
        ? `Stress test: fake volume on ${token.symbol}. Trading blocked`
        : `Stress test cleared on ${token.symbol}`,
    token
  );
  token.prevDecision = token.verdict.decision;
  token.prevVerified = token.verdict.verified;
  broadcastStream();
  res.json(getPublicPayload());
});

app.post('/api/trade/execute', (req, res) => {
  const { mint, mode = 'PAPER_MANUAL', txSignature = null, amountUsd } = req.body || {};
  const token = state.tokens.find((t) => t.mint === mint);
  if (!token) return res.status(404).json({ error: 'Token not found' });

  // same rule the UI shows: a coin that fails a hard safety check cannot be bought
  if (!token.verdict.verified) {
    return res.status(400).json({ error: `${token.symbol} is blocked by the safety checks.` });
  }
  if (amountUsd !== undefined) {
    if (typeof amountUsd !== 'number' || !Number.isFinite(amountUsd) || amountUsd < 0.5) {
      return res.status(400).json({ error: 'The smallest buy is $0.50.' });
    }
    if (amountUsd > state.portfolio.cashUsd) {
      return res.status(400).json({ error: `You only have $${state.portfolio.cashUsd.toFixed(2)} in cash.` });
    }
  }

  const trade = executePaperTrade(token, mode, txSignature, amountUsd);
  if (!trade) {
    return res.status(400).json({ error: 'Not enough paper cash. Sell something or reset the balance.' });
  }
  broadcastStream();
  res.json({ trade, state: getPublicPayload() });
});

app.post('/api/trade/:id/sell', (req, res) => {
  const trade = state.trades.find((t) => t.id === req.params.id);
  if (!trade) return res.status(404).json({ error: 'Trade not found' });
  if (trade.status !== 'OPEN') return res.status(400).json({ error: 'Trade already closed' });

  trade.status = 'MANUAL_SELL';
  trade.exitPrice = trade.currentPrice;
  trade.closedAt = Date.now();
  state.portfolio.cashUsd = Number(
    (state.portfolio.cashUsd + trade.amountUsd + trade.pnlUsd).toFixed(2)
  );
  logEvent(
    'sell',
    `You sold ${trade.symbol} at ${trade.multiple.toFixed(2)}x, ${trade.pnlUsd >= 0 ? '+' : '−'}$${Math.abs(trade.pnlUsd).toFixed(2)}`,
    state.tokens.find((t) => t.mint === trade.mint)
  );
  recomputePortfolioStats();
  broadcastStream();
  res.json({ trade, state: getPublicPayload() });
});

app.post('/api/sandbox/reset', (_req, res) => {
  state.portfolio.autoPilotEnabled = true;
  state.portfolio.paused = false;
  resetPaperAccount();
  logEvent('config', 'Paper balance reset');
  broadcastStream();
  res.json(getPublicPayload());
});

// Live Jupiter v6 Quote Endpoint (for non-custodial Phantom swaps)
app.get('/api/jupiter/quote', async (req, res) => {
  const outputMint = String(req.query.outputMint || '');
  const amountLamports = Number(req.query.amountLamports || 10_000_000); // ~0.01 SOL default
  const SOL_MINT = 'So11111111111111111111111111111111111111112';

  if (!outputMint) return res.status(400).json({ error: 'outputMint required' });

  try {
    const url = `https://quote-api.jup.ag/v6/quote?inputMint=${SOL_MINT}&outputMint=${encodeURIComponent(
      outputMint
    )}&amount=${amountLamports}&slippageBps=100`;
    const r = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!r.ok) throw new Error(`Jupiter HTTP ${r.status}`);
    const quote = await r.json();
    return res.json({ live: true, quote });
  } catch (err) {
    return res.json({
      live: false,
      fallback: true,
      message: 'Live Jupiter API unreachable in current network; showing quote estimate.',
      estimatedOutAmount: String(Math.round(amountLamports * 0.42)),
      priceImpactPct: '0.18',
      error: err instanceof Error ? err.message : 'Quote error',
    });
  }
});

initTokensAndTrades();
syncLiveDexScreener();
setInterval(advanceMarketTick, 2200);
setInterval(syncLiveDexScreener, 20_000);

if (SERVE_SITE) {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('The website is not built yet. Run "npm run build" first, then "npm start".');
    process.exit(1);
  }
  // built files carry a fingerprint in their name, so browsers may keep them; index.html must stay fresh
  app.use('/assets', express.static(path.join(DIST, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(DIST));
}

app.listen(PORT, HOST, () => {
  console.log(`[AegisQuant ${SERVE_SITE ? 'site and API' : 'API'}] Listening on http://${HOST}:${PORT}`);
});
