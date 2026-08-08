type Row = Record<string, any>;

function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

function sign(v: number): number {
  return v > 0 ? 1 : v < 0 ? -1 : 0;
}

function rsiZone(rsi: number): string {
  if (rsi >= 70) return "Overbought";
  if (rsi >= 50) return "Bullish (50–70)";
  if (rsi >= 30) return "Bearish (30–50)";
  return "Oversold";
}

function adxLevel(adx: number): string {
  if (adx >= 50) return "Very strong trend";
  if (adx >= 25) return "Strong trend";
  if (adx >= 20) return "Moderate trend";
  return "Weak / choppy";
}

export interface ConfidenceComponent {
  name: string;
  rawValue: string;
  contribution: number;
  weight: number;
  available: boolean;
}

export interface ConfidenceBreakdown {
  components: ConfidenceComponent[];
  totalScore: number | null;
  trendContext: {
    closeVsSma200: string | null;
    priceVsSuperTrend: string | null;
    adxLevel: string | null;
    volumeContext: string | null;
  };
}

export function computeConfidenceBreakdown(row: Row): ConfidenceBreakdown {
  const adx = num(row.adx_14);
  const rsi = num(row.rsi_14);
  const macdHist = num(row.macd_hist);
  const volRatio = num(row.vol_ratio_20);
  const supertrend = num(row.supertrend);
  const bbUpper = num(row.bb_upper);
  const bbLower = num(row.bb_lower);
  const close = num(row.close);
  const sma200 = num(row.sma_200);

  const components: ConfidenceComponent[] = [];
  const dir = (close !== null && sma200 !== null && close > sma200) ? 1 : -1;

  // 1. ADX × direction (30%)
  if (adx !== null && sma200 !== null && close !== null) {
    const contribution = Math.round(adx * dir * 0.30 * 10) / 10;
    components.push({
      name: "ADX(14) × Trend",
      rawValue: `${adx} (${close > sma200 ? "Above" : "Below"} SMA200)`,
      contribution,
      weight: 0.30,
      available: true,
    });
  } else {
    components.push({
      name: "ADX(14) × Trend",
      rawValue: "N/A",
      contribution: 0,
      weight: 0.30,
      available: false,
    });
  }

  // 2. RSI mapped to -100..+100 (20%)
  if (rsi !== null) {
    const mapped = ((rsi - 50) / 50) * 100;
    const contribution = Math.round(mapped * 0.20 * 10) / 10;
    components.push({
      name: "RSI(14) mapped",
      rawValue: `${rsi} (${rsiZone(rsi)})`,
      contribution,
      weight: 0.20,
      available: true,
    });
  } else {
    components.push({
      name: "RSI(14) mapped",
      rawValue: "N/A",
      contribution: 0,
      weight: 0.20,
      available: false,
    });
  }

  // 3. MACD Histogram sign × 50 (15%)
  if (macdHist !== null) {
    const contribution = Math.round(sign(macdHist) * 50 * 0.15 * 10) / 10;
    components.push({
      name: "MACD Histogram",
      rawValue: macdHist > 0 ? `+${macdHist}` : String(macdHist),
      contribution,
      weight: 0.15,
      available: true,
    });
  } else {
    components.push({
      name: "MACD Histogram",
      rawValue: "N/A",
      contribution: 0,
      weight: 0.15,
      available: false,
    });
  }

  // 4. Volume ratio conviction (15%)
  if (volRatio !== null && sma200 !== null && close !== null) {
    const conviction = Math.min(volRatio / 3, 1) * 50 * dir;
    const contribution = Math.round(conviction * 0.15 * 10) / 10;
    components.push({
      name: "Volume Ratio",
      rawValue: `${volRatio.toFixed(1)}× ${volRatio > 2 ? "(High)" : volRatio > 1 ? "(Normal)" : "(Low)"}`,
      contribution,
      weight: 0.15,
      available: true,
    });
  } else {
    components.push({
      name: "Volume Ratio",
      rawValue: "N/A",
      contribution: 0,
      weight: 0.15,
      available: false,
    });
  }

  // 5. SuperTrend alignment (10%)
  if (supertrend !== null && close !== null) {
    const contribution = Math.round((close > supertrend ? 50 : -50) * 0.10 * 10) / 10;
    components.push({
      name: "SuperTrend",
      rawValue: close > supertrend ? `Above (${supertrend.toFixed(0)})` : `Below (${supertrend.toFixed(0)})`,
      contribution,
      weight: 0.10,
      available: true,
    });
  } else {
    components.push({
      name: "SuperTrend",
      rawValue: "N/A",
      contribution: 0,
      weight: 0.10,
      available: false,
    });
  }

  // 6. BB position (10%)
  if (bbUpper !== null && bbLower !== null && close !== null && bbUpper !== bbLower) {
    const pos = (close - bbLower) / (bbUpper - bbLower);
    const contribution = Math.round((pos - 0.5) * 2 * 50 * 0.10 * 10) / 10;
    components.push({
      name: "BB Position",
      rawValue: `${(pos * 100).toFixed(0)}% of range`,
      contribution,
      weight: 0.10,
      available: true,
    });
  } else {
    components.push({
      name: "BB Position",
      rawValue: "N/A",
      contribution: 0,
      weight: 0.10,
      available: false,
    });
  }

  // Compute total score
  let score = 0;
  let totalWeight = 0;
  for (const c of components) {
    if (c.available) {
      score += c.contribution;
      totalWeight += c.weight;
    }
  }
  const totalScore = totalWeight > 0 ? Math.round((score / totalWeight) * 10) / 10 : null;

  // Trend context
  const trendContext = {
    closeVsSma200: (close !== null && sma200 !== null)
      ? `${close.toFixed(0)} ${close > sma200 ? ">" : "<"} ${sma200.toFixed(0)} → ${close > sma200 ? "Bullish" : "Bearish"}`
      : null,
    priceVsSuperTrend: (close !== null && supertrend !== null)
      ? `${close.toFixed(0)} ${close > supertrend ? ">" : "<"} ${supertrend.toFixed(0)} → ${close > supertrend ? "Bullish" : "Bearish"}`
      : null,
    adxLevel: adx !== null ? `${adx} → ${adxLevel(adx)}` : null,
    volumeContext: volRatio !== null
      ? `${volRatio.toFixed(1)}× ${volRatio > 2 ? "above-average conviction" : volRatio > 1 ? "normal volume" : "thin volume"}`
      : null,
  };

  return { components, totalScore, trendContext };
}

// Keep the simple function for backward compatibility
export function computeConfidence(row: Row): number | null {
  return computeConfidenceBreakdown(row).totalScore;
}
