import { Candle } from "../types.js";

const BODY_TINY = 0.10;
const BODY_SMALL = 0.30;
const WICK_LONG = 0.60;
const WICK_SHORT = 0.20;
const BODY_BIG = 0.70;

function body(c: Candle): number {
  return Math.abs(c.close - c.open);
}

function range(c: Candle): number {
  const r = c.high - c.low;
  return r === 0 ? NaN : r;
}

function isBull(c: Candle): boolean {
  return c.close > c.open;
}

function isBear(c: Candle): boolean {
  return c.close < c.open;
}

function lowerWick(c: Candle): number {
  const r = range(c);
  if (isNaN(r)) return 0;
  return (Math.min(c.open, c.close) - c.low) / r;
}

function upperWick(c: Candle): number {
  const r = range(c);
  if (isNaN(r)) return 0;
  return (c.high - Math.max(c.open, c.close)) / r;
}

export function doji(c: Candle): boolean {
  const r = range(c);
  if (isNaN(r) || r === 0) return false;
  return body(c) / r <= BODY_TINY;
}

export function hammer(c: Candle): boolean {
  const r = range(c);
  if (isNaN(r) || r === 0) return false;
  const bodyFrac = body(c) / r;
  return bodyFrac <= BODY_SMALL && lowerWick(c) >= WICK_LONG && upperWick(c) <= WICK_SHORT;
}

export function shootingStar(c: Candle): boolean {
  const r = range(c);
  if (isNaN(r) || r === 0) return false;
  const bodyFrac = body(c) / r;
  return bodyFrac <= BODY_SMALL && upperWick(c) >= WICK_LONG && lowerWick(c) <= WICK_SHORT;
}

export function marubozuBull(c: Candle): boolean {
  const r = range(c);
  if (isNaN(r) || r === 0) return false;
  const bodyFrac = body(c) / r;
  return isBull(c) && bodyFrac >= BODY_BIG && upperWick(c) <= 0.05 && lowerWick(c) <= 0.05;
}

export function marubozuBear(c: Candle): boolean {
  const r = range(c);
  if (isNaN(r) || r === 0) return false;
  const bodyFrac = body(c) / r;
  return isBear(c) && bodyFrac >= BODY_BIG && upperWick(c) <= 0.05 && lowerWick(c) <= 0.05;
}

export function engulfingBull(candles: Candle[], i: number): boolean {
  if (i < 1) return false;
  const prev = candles[i - 1], curr = candles[i];
  const prevBear = prev.close < prev.open;
  const currBull = curr.close > curr.open;
  const engulfs = curr.open <= prev.close && curr.close >= prev.open;
  return prevBear && currBull && engulfs;
}

export function engulfingBear(candles: Candle[], i: number): boolean {
  if (i < 1) return false;
  const prev = candles[i - 1], curr = candles[i];
  const prevBull = prev.close > prev.open;
  const currBear = curr.close < curr.open;
  const engulfs = curr.open >= prev.close && curr.close <= prev.open;
  return prevBull && currBear && engulfs;
}

export interface PatResult {
  pat_doji: boolean;
  pat_hammer: boolean;
  pat_shooting_star: boolean;
  pat_marubozu_bull: boolean;
  pat_marubozu_bear: boolean;
  pat_engulfing_bull: boolean;
  pat_engulfing_bear: boolean;
}

export function detectCandlestickPatterns(candles: Candle[]): PatResult[] {
  return candles.map((c, i) => ({
    pat_doji: doji(c),
    pat_hammer: hammer(c),
    pat_shooting_star: shootingStar(c),
    pat_marubozu_bull: marubozuBull(c),
    pat_marubozu_bear: marubozuBear(c),
    pat_engulfing_bull: engulfingBull(candles, i),
    pat_engulfing_bear: engulfingBear(candles, i),
  }));
}
