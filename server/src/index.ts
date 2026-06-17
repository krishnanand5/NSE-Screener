import express from "express";
import cors from "cors";
import { readFileSync, readdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { NseClient } from "./data/nse_client.js";
import { computeAllIndicators, FullResult } from "./indicators/technical.js";
import { evaluateRow } from "./engine/rules.js";
import {
  Candle, Indicators, StrategyResult, PatternRow, PatternMarker,
  AnalyzeResponse, HealthResponse,
} from "./types.js";
import yaml from "js-yaml";

const __dirname = dirname(fileURLToPath(import.meta.url));
const STRATEGIES_DIR = join(__dirname, "../../config/strategies");

const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json());

const client = new NseClient();

const PATTERN_DIRECTIONS: Record<string, string> = {
  pat_doji: "neutral",
  pat_hammer: "bullish",
  pat_shooting_star: "bearish",
  pat_marubozu_bull: "bullish",
  pat_marubozu_bear: "bearish",
  pat_engulfing_bull: "bullish",
  pat_engulfing_bear: "bearish",
  pat_double_top: "bearish",
  pat_double_bottom: "bullish",
  pat_hh_hl: "bullish",
  pat_ll_lh: "bearish",
  pat_head_shoulders: "bearish",
  pat_inv_head_shoulders: "bullish",
  pat_breakout_up: "bullish",
  pat_breakout_down: "bearish",
  pat_ascending_triangle: "bullish",
  pat_descending_triangle: "bearish",
  pat_symmetrical_triangle: "neutral",
};

const BULLISH_PATS = new Set([
  "pat_hammer", "pat_marubozu_bull", "pat_engulfing_bull",
  "pat_double_bottom", "pat_hh_hl", "pat_inv_head_shoulders",
  "pat_breakout_up", "pat_ascending_triangle",
]);

const BEARISH_PATS = new Set([
  "pat_shooting_star", "pat_marubozu_bear", "pat_engulfing_bear",
  "pat_double_top", "pat_ll_lh", "pat_head_shoulders",
  "pat_breakout_down", "pat_descending_triangle",
]);

const PAT_COLS = [
  "pat_doji", "pat_hammer", "pat_shooting_star", "pat_marubozu_bull", "pat_marubozu_bear",
  "pat_engulfing_bull", "pat_engulfing_bear", "pat_double_top", "pat_double_bottom",
  "pat_hh_hl", "pat_ll_lh", "pat_head_shoulders", "pat_inv_head_shoulders",
  "pat_breakout_up", "pat_breakout_down", "pat_ascending_triangle",
  "pat_descending_triangle", "pat_symmetrical_triangle",
];

interface ParsedCandle {
  ts: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  turnover: number | null;
}

function parseDate(d: string): Date {
  return new Date(d);
}

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function resampleCandles(candles: ParsedCandle[], timeframe: string): ParsedCandle[] {
  if (timeframe === "daily") return candles;
  if (candles.length === 0) return [];

  const grouped: Map<string, ParsedCandle[]> = new Map();
  for (const c of candles) {
    const dt = new Date(c.ts);
    let key: string;
    if (timeframe === "weekly") {
      const day = dt.getDay();
      const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
      const mon = new Date(dt);
      mon.setDate(diff);
      key = formatDate(mon);
    } else {
      key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-01`;
    }
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(c);
  }

  const result: ParsedCandle[] = [];
  for (const group of grouped.values()) {
    result.push({
      ts: group[0].ts,
      open: group[0].open,
      high: Math.max(...group.map(c => c.high)),
      low: Math.min(...group.map(c => c.low)),
      close: group[group.length - 1].close,
      volume: group.reduce((s, c) => s + c.volume, 0),
      turnover: group.some(c => c.turnover !== null) ? group.reduce((s, c) => s + (c.turnover || 0), 0) : null,
    });
  }
  return result.sort((a, b) => a.ts.localeCompare(b.ts));
}

app.get("/api/health", async (_req, res) => {
  const running = await client.isRunning();
  const response: HealthResponse = { status: "ok", nse_server: running };
  res.json(response);
});

app.get("/api/analyze", async (req, res) => {
  try {
    const symbol = (req.query.symbol as string || "TCS").toUpperCase();
    const years = parseInt(req.query.years as string || "2", 10);
    const timeframe = (req.query.timeframe as string || "daily") as "daily" | "weekly" | "monthly";

    const end = new Date();
    const start = new Date(end);
    start.setFullYear(start.getFullYear() - years);

    const raw = await client.getDailyData(
      symbol,
      start.toISOString().slice(0, 10),
      end.toISOString().slice(0, 10)
    );

    if (!raw || raw.length === 0) {
      res.status(404).json({ error: `No data for symbol ${symbol}` });
      return;
    }

    let candles: ParsedCandle[] = raw.map((c: any) => ({
      ts: c.mtimestamp,
      open: parseFloat(c.chOpeningPrice),
      high: parseFloat(c.chTradeHighPrice),
      low: parseFloat(c.chTradeLowPrice),
      close: parseFloat(c.chClosingPrice),
      volume: parseInt(c.chTotTradedQty, 10),
      turnover: c.chTotTradedVal ? parseFloat(c.chTotTradedVal) : null,
    }));

    candles = candles
      .map(c => ({ ...c, ts: formatDate(new Date(c.ts)) }))
      .sort((a, b) => a.ts.localeCompare(b.ts));

    candles = resampleCandles(candles, timeframe);

    const indicatorResults = computeAllIndicators(
      candles.map(c => ({
        ts: c.ts,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
        turnover: c.turnover,
      }))
    );

    const responseCandles: Candle[] = candles.map((c, i) => ({
      ts: c.ts,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
      volume: c.volume,
      turnover: c.turnover,
    }));

    const latest = indicatorResults[indicatorResults.length - 1];

    const latestIndicators: Indicators = {
      rsi_14: latest.rsi_14 ?? null,
      macd: latest.macd ?? null,
      macd_signal: latest.macd_signal ?? null,
      macd_hist: latest.macd_hist ?? null,
      sma_20: latest.sma_20 ?? null,
      sma_50: latest.sma_50 ?? null,
      sma_200: latest.sma_200 ?? null,
      adx_14: latest.adx_14 ?? null,
      atr_14: latest.atr_14 ?? null,
      bb_upper: latest.bb_upper ?? null,
      bb_lower: latest.bb_lower ?? null,
      vol_ratio_20: latest.vol_ratio_20 ?? null,
      hi_52w: latest.hi_52w ?? null,
      lo_52w: latest.lo_52w ?? null,
      supertrend: latest.supertrend ?? null,
      close: candles[candles.length - 1]?.close ?? null,
    };

    const latestPatterns: Record<string, boolean> = {};
    for (const c of PAT_COLS) {
      latestPatterns[c] = !!(latest as any)[c];
    }

    const markers: PatternMarker[] = [];
    for (let i = 0; i < indicatorResults.length; i++) {
      const r = indicatorResults[i];
      for (const c of PAT_COLS) {
        if ((r as any)[c]) {
          markers.push({ ts: candles[i].ts, pattern: c, direction: PATTERN_DIRECTIONS[c] || "neutral" });
        }
      }
    }

    // Projected target per bar
    const last20 = Math.max(0, indicatorResults.length - 20);
    const patternHistory: PatternRow[] = [];
    for (let i = last20; i < indicatorResults.length; i++) {
      const r = indicatorResults[i];
      const c = candles[i];
      const patValues: Record<string, boolean> = {};
      for (const col of PAT_COLS) {
        patValues[col] = !!(r as any)[col];
      }

      const fired = PAT_COLS.filter(col => (r as any)[col]);
      let projectedTarget: number | null = null;
      let projectedDir: string | null = null;

      if (fired.length > 0) {
        const bullFired = fired.some(p => BULLISH_PATS.has(p));
        const bearFired = fired.some(p => BEARISH_PATS.has(p));
        const atr = r.atr_14;
        if (atr !== null) {
          const hasStructural = fired.some(p => p.startsWith("pat_double_") || p.startsWith("pat_head_") || p.startsWith("pat_breakout_") || p.startsWith("pat_") && (p.includes("triangle") || p.includes("hh_hl") || p.includes("ll_lh")));
          const multi = hasStructural ? 2.0 : 1.5;
          if (bullFired && !bearFired) {
            projectedTarget = c.close + atr * multi;
            projectedDir = "up";
          } else if (bearFired && !bullFired) {
            projectedTarget = c.close - atr * multi;
            projectedDir = "down";
          }
        }
      }

      patternHistory.push({
        ts: c.ts,
        ...patValues,
        swing_pct: r.next_swing_pct,
        projected_target: projectedTarget,
        projected_dir: projectedDir,
      } as PatternRow);
    }

    // S/R from swing points
    const latestClose = candles[candles.length - 1]?.close ?? 0;
    let nearestResistance: number | null = null;
    let nearestSupport: number | null = null;

    const swingHighs: number[] = [];
    const swingLows: number[] = [];
    for (let i = 0; i < indicatorResults.length; i++) {
      if (indicatorResults[i].swing_high) swingHighs.push(candles[i].high);
      if (indicatorResults[i].swing_low) swingLows.push(candles[i].low);
    }

    const above = swingHighs.filter(h => h > latestClose);
    if (above.length > 0) nearestResistance = Math.min(...above);
    const below = swingLows.filter(l => l < latestClose);
    if (below.length > 0) nearestSupport = Math.max(...below);

    // Strategies
    let strategyFiles: string[] = [];
    try { strategyFiles = readdirSync(STRATEGIES_DIR).filter(f => f.endsWith(".yaml")); } catch {}

    const strategies: StrategyResult[] = [];
    for (const fname of strategyFiles.sort()) {
      try {
        const content = readFileSync(join(STRATEGIES_DIR, fname), "utf-8");
        const cfg = yaml.load(content) as any;
        const rules: string[] = cfg?.rules || [];
        if (rules.length === 0) continue;

        const row: Record<string, any> = {};
        for (const key of Object.keys(latest)) {
          row[key] = (latest as any)[key];
        }
        row.close = candles[candles.length - 1]?.close ?? 0;

        const { passed, failed } = evaluateRow(row, rules);
        strategies.push({ name: cfg.strategy || fname.replace(".yaml", ""), passed, failed_rules: failed });
      } catch {}
    }

    const response: AnalyzeResponse = {
      symbol,
      candles: responseCandles,
      latest_indicators: latestIndicators,
      latest_patterns: latestPatterns,
      pattern_history: patternHistory,
      strategies,
      markers,
      nearest_resistance: nearestResistance,
      nearest_support: nearestSupport,
    };

    res.json(response);
  } catch (err: any) {
    console.error("analyze error:", err);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

const PORT = parseInt(process.env.PORT || "8000", 10);
app.listen(PORT, () => {
  console.log(`NSE Screener API server listening on port ${PORT}`);
});
