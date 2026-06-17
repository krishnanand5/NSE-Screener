import * as ti from "technicalindicators";
import { Candle } from "../types.js";
import { detectCandlestickPatterns, PatResult } from "./candlestick.js";
import { detectStructuralPatterns, StructResult } from "./structure.js";

export interface FullResult extends PatResult, StructResult {
  sma_20: number | null;
  sma_50: number | null;
  sma_100: number | null;
  sma_200: number | null;
  ema_20: number | null;
  ema_50: number | null;
  ema_100: number | null;
  ema_200: number | null;
  adx_14: number | null;
  supertrend: number | null;
  rsi_14: number | null;
  macd: number | null;
  macd_signal: number | null;
  macd_hist: number | null;
  stoch_k: number | null;
  stoch_d: number | null;
  willr_14: number | null;
  roc: number | null;
  bb_upper: number | null;
  bb_middle: number | null;
  bb_lower: number | null;
  atr_14: number | null;
  kc_upper: number | null;
  kc_lower: number | null;
  obv: number | null;
  vol_sma_20: number | null;
  vol_ratio_20: number | null;
  hi_52w: number | null;
  lo_52w: number | null;
}

function padLeft<T>(arr: T[], targetLen: number, fill: T): T[] {
  if (arr.length >= targetLen) return arr;
  return [...new Array(targetLen - arr.length).fill(fill), ...arr];
}

function peek<T>(arr: T[], i: number, offset: number): T | null {
  return i + offset >= 0 && i + offset < arr.length ? arr[i + offset] : null;
}

export function computeAllIndicators(candles: Candle[]): FullResult[] {
  const n = candles.length;
  if (n === 0) return [];

  const close = candles.map(c => c.close);
  const high = candles.map(c => c.high);
  const low = candles.map(c => c.low);
  const open = candles.map(c => c.open);
  const volume = candles.map(c => c.volume);

  // Trend
  const sma20 = computeSMA(close, 20);
  const sma50 = computeSMA(close, 50);
  const sma100 = computeSMA(close, 100);
  const sma200 = computeSMA(close, 200);
  const ema20 = computeEMA(close, 20);
  const ema50 = computeEMA(close, 50);
  const ema100 = computeEMA(close, 100);
  const ema200 = computeEMA(close, 200);
  const adxArr = computeADX(high, low, close);
  const supertrendArr = computeSuperTrend(high, low, close);

  // Momentum
  const rsi = computeRSI(close);
  const macdArr = computeMACD(close);
  const stochArr = computeStochastic(high, low, close);
  const willr = computeWilliamsR(high, low, close);
  const roc = computeROC(close);

  // Volatility
  const bbArr = computeBollingerBands(close);
  const atrArr = computeATR(high, low, close);
  const kcArr = computeKeltnerChannels(high, low, close);

  // Volume
  const obv = computeOBV(close, volume);
  const volSma20 = computeSMA(volume.map(v => v), 20);

  // Sliding window 52w hi/lo
  const hi52w: (number | null)[] = new Array(n).fill(null);
  const lo52w: (number | null)[] = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - 251);
    let mh = -Infinity, ml = Infinity;
    for (let j = lo; j <= i; j++) {
      if (candles[j].high > mh) mh = candles[j].high;
      if (candles[j].low < ml) ml = candles[j].low;
    }
    hi52w[i] = mh;
    lo52w[i] = ml;
  }

  // Patterns
  const patResults = detectCandlestickPatterns(candles);
  const structResults = detectStructuralPatterns(candles);

  // Volume ratio
  const volRatio20: (number | null)[] = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    if (volSma20[i] !== null && volSma20[i]! > 0) {
      volRatio20[i] = volume[i] / volSma20[i]!;
    }
  }

  // Merge all into FullResult[]
  return Array.from({ length: n }, (_, i) => ({
    // Trend
    sma_20: sma20[i] ?? null,
    sma_50: sma50[i] ?? null,
    sma_100: sma100[i] ?? null,
    sma_200: sma200[i] ?? null,
    ema_20: ema20[i] ?? null,
    ema_50: ema50[i] ?? null,
    ema_100: ema100[i] ?? null,
    ema_200: ema200[i] ?? null,
    adx_14: adxArr[i]?.adx ?? null,
    supertrend: supertrendArr[i] ?? null,
    // Momentum
    rsi_14: rsi[i] ?? null,
    macd: macdArr[i]?.MACD ?? null,
    macd_signal: macdArr[i]?.signal ?? null,
    macd_hist: macdArr[i]?.histogram ?? null,
    stoch_k: stochArr[i]?.k ?? null,
    stoch_d: stochArr[i]?.d ?? null,
    willr_14: willr[i] ?? null,
    roc: roc[i] ?? null,
    // Volatility
    bb_upper: bbArr[i]?.upper ?? null,
    bb_middle: bbArr[i]?.middle ?? null,
    bb_lower: bbArr[i]?.lower ?? null,
    atr_14: atrArr[i] ?? null,
    kc_upper: kcArr[i]?.upper ?? null,
    kc_lower: kcArr[i]?.lower ?? null,
    // Volume
    obv: obv[i] ?? null,
    vol_sma_20: volSma20[i] ?? null,
    vol_ratio_20: volRatio20[i] ?? null,
    // 52w
    hi_52w: hi52w[i],
    lo_52w: lo52w[i],
    // Patterns
    ...patResults[i],
    ...structResults[i],
  }));
}

function computeSMA(values: number[], period: number): (number | null)[] {
  if (values.length < period) return new Array(values.length).fill(null);
  const result = new ti.SMA({ values, period }).getResult();
  return padLeft(result, values.length, null);
}

function computeEMA(values: number[], period: number): (number | null)[] {
  if (values.length < period) return new Array(values.length).fill(null);
  const result = new ti.EMA({ values, period }).getResult();
  return padLeft(result, values.length, null);
}

function computeRSI(values: number[]): (number | null)[] {
  if (values.length < 14) return new Array(values.length).fill(null);
  const result = new ti.RSI({ values, period: 14 }).getResult();
  return padLeft(result, values.length, null);
}

function computeMACD(values: number[]): ({ MACD: number; signal: number; histogram: number } | null)[] {
  if (values.length < 35) return new Array(values.length).fill(null);
  const result = new ti.MACD({ values, fastPeriod: 12, slowPeriod: 26, signalPeriod: 9, SimpleMAOscillator: false, SimpleMASignal: false }).getResult();
  return padLeft(result, values.length, null);
}

function computeADX(high: number[], low: number[], close: number[]): ({ adx: number; pdi: number; mdi: number } | null)[] {
  if (close.length < 14) return new Array(close.length).fill(null);
  const result = new ti.ADX({ high, low, close, period: 14 }).getResult();
  return padLeft(result, close.length, null);
}

function computeStochastic(high: number[], low: number[], close: number[]): ({ k: number; d: number } | null)[] {
  if (close.length < 14) return new Array(close.length).fill(null);
  const result = new ti.Stochastic({ high, low, close, period: 14, signalPeriod: 3 }).getResult();
  return padLeft(result, close.length, null);
}

function computeWilliamsR(high: number[], low: number[], close: number[]): (number | null)[] {
  if (close.length < 14) return new Array(close.length).fill(null);
  const result = new ti.WilliamsR({ high, low, close, period: 14 }).getResult();
  return padLeft(result, close.length, null);
}

function computeROC(values: number[]): (number | null)[] {
  if (values.length < 10) return new Array(values.length).fill(null);
  const result = new ti.ROC({ values, period: 10 }).getResult();
  return padLeft(result, values.length, null);
}

function computeBollingerBands(values: number[]): ({ upper: number; middle: number; lower: number; pb: number } | null)[] {
  if (values.length < 20) return new Array(values.length).fill(null);
  const result = new ti.BollingerBands({ values, period: 20, stdDev: 2 }).getResult();
  return padLeft(result, values.length, null);
}

function computeATR(high: number[], low: number[], close: number[]): (number | null)[] {
  if (close.length < 14) return new Array(close.length).fill(null);
  const result = new ti.ATR({ high, low, close, period: 14 }).getResult();
  return padLeft(result, close.length, null);
}

function computeKeltnerChannels(high: number[], low: number[], close: number[]): ({ upper: number; middle: number; lower: number } | null)[] {
  if (close.length < 20) return new Array(close.length).fill(null);
  const result = new ti.KeltnerChannels({ high, low, close, maPeriod: 20, atrPeriod: 20, multiplier: 2, useSMA: false }).getResult();
  return padLeft(result, close.length, null);
}

function computeOBV(close: number[], volume: number[]): (number | null)[] {
  if (close.length < 2) return new Array(close.length).fill(null);
  const result = new ti.OBV({ close, volume }).getResult();
  return padLeft(result, close.length, null);
}

function computeSuperTrend(high: number[], low: number[], close: number[]): (number | null)[] {
  const period = 7, multiplier = 3;
  const n = close.length;
  if (n < period) return new Array(n).fill(null);

  const atr = computeATR(high, low, close);
  const out: (number | null)[] = new Array(n).fill(null);
  let prevUpper = 0, prevLower = 0, prevTrend = 1;

  for (let i = period - 1; i < n; i++) {
    const a = atr[i];
    if (a === null) continue;

    const hl2 = (high[i] + low[i]) / 2;
    let upper = hl2 + multiplier * a;
    let lower = hl2 - multiplier * a;

    if (i > period - 1) {
      upper = (upper < prevUpper || close[i - 1] > prevUpper) ? upper : prevUpper;
      lower = (lower > prevLower || close[i - 1] < prevLower) ? lower : prevLower;
    }

    const trend = close[i] <= upper ? -1 : 1;
    out[i] = trend === -1 ? upper : lower;

    prevUpper = upper;
    prevLower = lower;
    prevTrend = trend;
  }
  return out;
}
