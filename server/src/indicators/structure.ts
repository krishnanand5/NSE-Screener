import { Candle } from "../types.js";

const PATTERN_TOLERANCE = 0.02;

function recentPoints(mask: boolean[], n: number): number[] {
  const idxs: number[] = [];
  for (let i = mask.length - 1; i >= 0 && idxs.length < n; i--) {
    if (mask[i]) idxs.unshift(i);
  }
  return idxs;
}

function windowPoints(mask: boolean[], n: number, window = 50): number[] {
  const cutoff = Math.max(0, mask.length - window);
  const idxs: number[] = [];
  for (let i = mask.length - 1; i >= cutoff && idxs.length < n; i--) {
    if (mask[i]) idxs.unshift(i);
  }
  return idxs;
}

export function findSwings(candles: Candle[], order = 5): { swingHigh: boolean[]; swingLow: boolean[] } {
  const n = candles.length;
  const swingHigh = new Array(n).fill(false);
  const swingLow = new Array(n).fill(false);
  const win = 2 * order + 1;

  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - order);
    const hi = Math.min(n - 1, i + order);
    let maxH = -Infinity, minL = Infinity;
    for (let j = lo; j <= hi; j++) {
      if (candles[j].high > maxH) maxH = candles[j].high;
      if (candles[j].low < minL) minL = candles[j].low;
    }
    if (candles[i].high === maxH) swingHigh[i] = true;
    if (candles[i].low === minL) swingLow[i] = true;
  }

  return { swingHigh, swingLow };
}

function doubleTop(candles: Candle[], swingHigh: boolean[], tolerance = 0.02): boolean[] {
  const out = new Array(candles.length).fill(false);
  const pts = recentPoints(swingHigh, 4);
  if (pts.length < 2) return out;

  for (let k = 0; k < pts.length - 1; k++) {
    const i1 = pts[k], i2 = pts[k + 1];
    const h1 = candles[i1].high, h2 = candles[i2].high;
    if (Math.abs(h1 - h2) / Math.max(h1, h2) > tolerance) continue;
    if (i2 - i1 < 5) continue;

    let neckline = Infinity;
    for (let j = i1 + 1; j < i2; j++) {
      if (candles[j].low < neckline) neckline = candles[j].low;
    }
    if (!isFinite(neckline)) continue;

    for (let j = i2; j < candles.length; j++) {
      if (candles[j].close < neckline) {
        out[j] = true;
        break;
      }
    }
  }
  return out;
}

function doubleBottom(candles: Candle[], swingLow: boolean[], tolerance = 0.02): boolean[] {
  const out = new Array(candles.length).fill(false);
  const pts = recentPoints(swingLow, 4);
  if (pts.length < 2) return out;

  for (let k = 0; k < pts.length - 1; k++) {
    const i1 = pts[k], i2 = pts[k + 1];
    const l1 = candles[i1].low, l2 = candles[i2].low;
    if (Math.abs(l1 - l2) / Math.max(Math.abs(l1), Math.abs(l2)) > tolerance) continue;
    if (i2 - i1 < 5) continue;

    let neckline = -Infinity;
    for (let j = i1 + 1; j < i2; j++) {
      if (candles[j].high > neckline) neckline = candles[j].high;
    }
    if (!isFinite(neckline)) continue;

    for (let j = i2; j < candles.length; j++) {
      if (candles[j].close > neckline) {
        out[j] = true;
        break;
      }
    }
  }
  return out;
}

function higherHighHigherLow(candles: Candle[], swingHigh: boolean[], swingLow: boolean[]): boolean[] {
  const out = new Array(candles.length).fill(false);
  const hPts = recentPoints(swingHigh, 3);
  const lPts = recentPoints(swingLow, 3);
  if (hPts.length < 3 || lPts.length < 3) return out;

  const hh = candles[hPts[2]].high > candles[hPts[1]].high && candles[hPts[1]].high > candles[hPts[0]].high;
  const hl = candles[lPts[2]].low > candles[lPts[1]].low && candles[lPts[1]].low > candles[lPts[0]].low;
  if (hh && hl) out[hPts[2]] = true;
  return out;
}

function lowerLowLowerHigh(candles: Candle[], swingHigh: boolean[], swingLow: boolean[]): boolean[] {
  const out = new Array(candles.length).fill(false);
  const hPts = recentPoints(swingHigh, 3);
  const lPts = recentPoints(swingLow, 3);
  if (hPts.length < 3 || lPts.length < 3) return out;

  const ll = candles[lPts[2]].low < candles[lPts[1]].low && candles[lPts[1]].low < candles[lPts[0]].low;
  const lh = candles[hPts[2]].high < candles[hPts[1]].high && candles[hPts[1]].high < candles[hPts[0]].high;
  if (ll && lh) out[lPts[2]] = true;
  return out;
}

function headAndShoulders(candles: Candle[], swingHigh: boolean[], swingLow: boolean[]): boolean[] {
  const out = new Array(candles.length).fill(false);
  const hPts = recentPoints(swingHigh, 3);
  const lPts = recentPoints(swingLow, 2);
  if (hPts.length < 3 || lPts.length < 2) return out;

  const [lsIdx, headIdx, rsIdx] = [hPts[0], hPts[1], hPts[2]];
  const lsH = candles[lsIdx].high, headH = candles[headIdx].high, rsH = candles[rsIdx].high;
  if (!(headH > lsH && headH > rsH)) return out;

  const shoulderTol = 0.04;
  if (Math.abs(lsH - rsH) / Math.max(lsH, rsH) > shoulderTol) return out;

  let t1 = Infinity, t2 = Infinity;
  for (let j = lsIdx + 1; j < headIdx; j++) if (candles[j].low < t1) t1 = candles[j].low;
  for (let j = headIdx + 1; j < rsIdx; j++) if (candles[j].low < t2) t2 = candles[j].low;
  if (!isFinite(t1) || !isFinite(t2)) return out;

  const neckline = (t1 + t2) / 2;
  for (let j = rsIdx; j < candles.length; j++) {
    if (candles[j].close < neckline) { out[j] = true; break; }
  }
  return out;
}

function inverseHeadAndShoulders(candles: Candle[], swingHigh: boolean[], swingLow: boolean[]): boolean[] {
  const out = new Array(candles.length).fill(false);
  const hPts = recentPoints(swingHigh, 2);
  const lPts = recentPoints(swingLow, 3);
  if (hPts.length < 2 || lPts.length < 3) return out;

  const [lsIdx, headIdx, rsIdx] = [lPts[0], lPts[1], lPts[2]];
  const lsL = candles[lsIdx].low, headL = candles[headIdx].low, rsL = candles[rsIdx].low;
  if (!(headL < lsL && headL < rsL)) return out;

  const shoulderTol = 0.04;
  if (Math.abs(lsL - rsL) / Math.max(Math.abs(lsL), Math.abs(rsL)) > shoulderTol) return out;

  let p1 = -Infinity, p2 = -Infinity;
  for (let j = lsIdx + 1; j < headIdx; j++) if (candles[j].high > p1) p1 = candles[j].high;
  for (let j = headIdx + 1; j < rsIdx; j++) if (candles[j].high > p2) p2 = candles[j].high;
  if (!isFinite(p1) || !isFinite(p2)) return out;

  const neckline = (p1 + p2) / 2;
  for (let j = rsIdx; j < candles.length; j++) {
    if (candles[j].close > neckline) { out[j] = true; break; }
  }
  return out;
}

function localPeaks(highs: number[]): boolean[] {
  const n = highs.length;
  const out = new Array(n).fill(false);
  for (let i = 0; i < n; i++) {
    const prev = i > 0 ? highs[i - 1] : -Infinity;
    const next = i < n - 1 ? highs[i + 1] : -Infinity;
    if (highs[i] > prev && highs[i] > next) out[i] = true;
  }
  return out;
}

function localTroughs(lows: number[]): boolean[] {
  const n = lows.length;
  const out = new Array(n).fill(false);
  for (let i = 0; i < n; i++) {
    const prev = i > 0 ? lows[i - 1] : Infinity;
    const next = i < n - 1 ? lows[i + 1] : Infinity;
    if (lows[i] < prev && lows[i] < next) out[i] = true;
  }
  return out;
}

function horizontal(vals: number[], tol = PATTERN_TOLERANCE): boolean {
  if (vals.length < 2) return true;
  const mid = (Math.max(...vals) + Math.min(...vals)) / 2;
  return vals.every(v => Math.abs(v - mid) / mid <= tol);
}

function triangleBreakout(
  out: boolean[],
  candles: Candle[],
  hIdxs: number[],
  lIdxs: number[],
  side: string
): boolean[] {
  const lastIdx = Math.max(hIdxs[hIdxs.length - 1], lIdxs[lIdxs.length - 1]);
  out[lastIdx] = true;

  if (side === "bullish") {
    const level = hIdxs.slice(-3).reduce((s, i) => s + candles[i].high, 0) / 3;
    for (let j = lastIdx + 1; j < candles.length; j++) {
      if (candles[j].close > level) { out[j] = true; break; }
    }
  } else if (side === "bearish") {
    const level = lIdxs.slice(-3).reduce((s, i) => s + candles[i].low, 0) / 3;
    for (let j = lastIdx + 1; j < candles.length; j++) {
      if (candles[j].close < level) { out[j] = true; break; }
    }
  } else {
    const upper = candles[hIdxs[hIdxs.length - 1]].high;
    const lower = candles[lIdxs[lIdxs.length - 1]].low;
    for (let j = lastIdx + 1; j < candles.length; j++) {
      const c = candles[j].close;
      if (c > upper || c < lower) { out[j] = true; break; }
    }
  }
  return out;
}

function checkTriangle(
  candles: Candle[],
  peaks: boolean[],
  troughs: boolean[],
  pattern: string
): boolean[] {
  const out = new Array(candles.length).fill(false);
  const hi = peaks.map((v, i) => v ? i : -1).filter(i => i >= 0);
  const li = troughs.map((v, i) => v ? i : -1).filter(i => i >= 0);
  if (hi.length < 3 || li.length < 3) return out;

  for (let si = Math.max(0, hi.length - 6); si <= hi.length - 3; si++) {
    for (let sj = Math.max(0, li.length - 6); sj <= li.length - 3; sj++) {
      const h3 = hi.slice(si, si + 3);
      const l3 = li.slice(sj, sj + 3);
      const hVals = h3.map(i => candles[i].high);
      const lVals = l3.map(i => candles[i].low);

      let ok = false;
      if (pattern === "ascending") {
        ok = horizontal(hVals, 0.03) && lVals[2] > lVals[1] && lVals[1] > lVals[0];
      } else if (pattern === "descending") {
        ok = horizontal(lVals, 0.03) && hVals[2] < hVals[1] && hVals[1] < hVals[0];
      } else {
        ok = hVals[2] < hVals[1] && hVals[1] < hVals[0] && lVals[2] > lVals[1] && lVals[1] > lVals[0];
      }
      if (!ok) continue;

      const firstRange = hVals[0] - lVals[0];
      const lastRange = hVals[2] - lVals[2];
      if (lastRange >= firstRange) continue;

      const side = pattern === "ascending" ? "bullish" : pattern === "descending" ? "bearish" : "either";
      return triangleBreakout(out, candles, h3, l3, side);
    }
  }
  return out;
}

function ascendingTriangle(candles: Candle[]): boolean[] {
  const peaks = localPeaks(candles.map(c => c.high));
  const troughs = localTroughs(candles.map(c => c.low));
  return checkTriangle(candles, peaks, troughs, "ascending");
}

function descendingTriangle(candles: Candle[]): boolean[] {
  const peaks = localPeaks(candles.map(c => c.high));
  const troughs = localTroughs(candles.map(c => c.low));
  return checkTriangle(candles, peaks, troughs, "descending");
}

function symmetricalTriangle(candles: Candle[]): boolean[] {
  const peaks = localPeaks(candles.map(c => c.high));
  const troughs = localTroughs(candles.map(c => c.low));
  return checkTriangle(candles, peaks, troughs, "symmetrical");
}

function nextSwingPct(candles: Candle[], swingHigh: boolean[], swingLow: boolean[]): (number | null)[] {
  const n = candles.length;
  const out: (number | null)[] = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let price: number | null = null;
      if (swingHigh[j]) price = candles[j].high;
      else if (swingLow[j]) price = candles[j].low;
      if (price !== null) {
        out[i] = ((price - candles[i].close) / candles[i].close) * 100;
        break;
      }
    }
  }
  return out;
}

export interface StructResult {
  swing_high: boolean;
  swing_low: boolean;
  next_swing_pct: number | null;
  pat_double_top: boolean;
  pat_double_bottom: boolean;
  pat_hh_hl: boolean;
  pat_ll_lh: boolean;
  pat_head_shoulders: boolean;
  pat_inv_head_shoulders: boolean;
  pat_ascending_triangle: boolean;
  pat_descending_triangle: boolean;
  pat_symmetrical_triangle: boolean;
  pat_breakout_up: boolean;
  pat_breakout_down: boolean;
}

export function detectStructuralPatterns(candles: Candle[]): StructResult[] {
  const { swingHigh, swingLow } = findSwings(candles);
  const doubleTopArr = doubleTop(candles, swingHigh);
  const doubleBottomArr = doubleBottom(candles, swingLow);
  const hhhl = higherHighHigherLow(candles, swingHigh, swingLow);
  const lllh = lowerLowLowerHigh(candles, swingHigh, swingLow);
  const hs = headAndShoulders(candles, swingHigh, swingLow);
  const ihs = inverseHeadAndShoulders(candles, swingHigh, swingLow);
  const ascTri = ascendingTriangle(candles);
  const descTri = descendingTriangle(candles);
  const symTri = symmetricalTriangle(candles);
  const nsp = nextSwingPct(candles, swingHigh, swingLow);
  const n = candles.length;

  const patBreakoutUp: boolean[] = new Array(n).fill(false);
  const patBreakoutDown: boolean[] = new Array(n).fill(false);

  for (let i = 0; i < n; i++) {
    let bull = doubleBottomArr[i] || ihs[i] || hhhl[i] || ascTri[i];
    let bear = doubleTopArr[i] || hs[i] || lllh[i] || descTri[i] || symTri[i];
    for (let k = Math.max(0, i - 4); k <= i; k++) {
      if (k >= 0 && k < n) {
        if (doubleBottomArr[k] || ihs[k] || hhhl[k] || ascTri[k]) bull = true;
        if (doubleTopArr[k] || hs[k] || lllh[k] || descTri[k] || symTri[k]) bear = true;
      }
    }
    patBreakoutUp[i] = bull;
    patBreakoutDown[i] = bear;
  }

  return Array.from({ length: n }, (_, i) => ({
    swing_high: swingHigh[i],
    swing_low: swingLow[i],
    next_swing_pct: nsp[i],
    pat_double_top: doubleTopArr[i],
    pat_double_bottom: doubleBottomArr[i],
    pat_hh_hl: hhhl[i],
    pat_ll_lh: lllh[i],
    pat_head_shoulders: hs[i],
    pat_inv_head_shoulders: ihs[i],
    pat_ascending_triangle: ascTri[i],
    pat_descending_triangle: descTri[i],
    pat_symmetrical_triangle: symTri[i],
    pat_breakout_up: patBreakoutUp[i],
    pat_breakout_down: patBreakoutDown[i],
  }));
}
