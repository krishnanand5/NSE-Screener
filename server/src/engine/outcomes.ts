import { PatternOutcome } from "../types.js";
import { PivotLevels } from "./pivots.js";

export interface ForwardBar {
  high: number;
  low: number;
  close: number;
}

export interface OutcomeParams {
  entry: number;
  direction: "up" | "down";
  atr: number;
  target?: number;
  pivots?: PivotLevels;
  nearResistance: number | null;
  nearSupport: number | null;
  forward: ForwardBar[];
  maxBars: number;
}

export interface OutcomeResult {
  outcome: PatternOutcome;
  forward_return_pct: number | null;
}

function resolved(outcome: PatternOutcome, close: number, entry: number): OutcomeResult {
  return { outcome, forward_return_pct: ((close - entry) / entry) * 100 };
}

export function evaluateOutcome(params: OutcomeParams): OutcomeResult {
  const { entry, direction, atr, target, pivots, nearResistance, nearSupport, forward, maxBars } = params;
  const stop = direction === "up" ? entry - atr : entry + atr;

  if (pivots) {
    for (const bar of forward) {
      if (direction === "up") {
        if (bar.low <= stop) return resolved("reversed", bar.close, entry);
        if (bar.close < pivots.s3) return resolved("reversed", bar.close, entry);
        if (bar.high >= pivots.r1) return resolved("hit", bar.close, entry);
      } else {
        if (bar.high >= stop) return resolved("reversed", bar.close, entry);
        if (bar.close > pivots.r3) return resolved("reversed", bar.close, entry);
        if (bar.low <= pivots.s1) return resolved("hit", bar.close, entry);
      }
    }
  } else {
    for (const bar of forward) {
      if (direction === "up") {
        if (bar.low <= stop) return resolved("reversed", bar.close, entry);
        if (nearSupport !== null && bar.close < nearSupport) return resolved("reversed", bar.close, entry);
        if (nearResistance !== null && bar.close > nearResistance) return resolved("hit", bar.close, entry);
        if (target !== undefined && bar.high >= target) return resolved("hit", bar.close, entry);
      } else {
        if (bar.high >= stop) return resolved("reversed", bar.close, entry);
        if (nearResistance !== null && bar.close > nearResistance) return resolved("reversed", bar.close, entry);
        if (nearSupport !== null && bar.close < nearSupport) return resolved("hit", bar.close, entry);
        if (target !== undefined && bar.low <= target) return resolved("hit", bar.close, entry);
      }
    }
  }

  const last = forward[forward.length - 1];
  if (last && forward.length >= maxBars) {
    return resolved("expired", last.close, entry);
  }
  return { outcome: "pending", forward_return_pct: last ? ((last.close - entry) / entry) * 100 : null };
}
