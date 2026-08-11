export interface Candle {
  ts: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  turnover: number | null;
}

export interface Indicators {
  rsi_14: number | null;
  macd: number | null;
  macd_signal: number | null;
  macd_hist: number | null;
  sma_20: number | null;
  sma_50: number | null;
  sma_200: number | null;
  adx_14: number | null;
  atr_14: number | null;
  bb_upper: number | null;
  bb_lower: number | null;
  vol_ratio_20: number | null;
  hi_52w: number | null;
  lo_52w: number | null;
  supertrend: number | null;
  close: number | null;
}

export interface Fundamentals {
  pe_ttm: number;
  pb: number;
  roe: number;
  roce: number;
  ttm_pat: number;
}

export type InsightGroup = "valuation" | "quality" | "momentum" | "volume";

export interface Insight {
  key: string;
  label: string;
  group: InsightGroup;
  value: number | null;
  threshold: string;
  pass: boolean;
  phrase: string;
}

export interface GroupSummary {
  group: InsightGroup;
  label: string;
  passed: number;
  total: number;
  takeaway: string;
}

export type PatternOutcome = "hit" | "reversed" | "expired" | "pending" | "neutral";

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

export interface PivotLevels {
  pp: number;
  r1: number;
  r2: number;
  r3: number;
  s1: number;
  s2: number;
  s3: number;
}

export interface PatternRow {
  ts: string;
  pat_doji: boolean;
  pat_hammer: boolean;
  pat_shooting_star: boolean;
  pat_marubozu_bull: boolean;
  pat_marubozu_bear: boolean;
  pat_engulfing_bull: boolean;
  pat_engulfing_bear: boolean;
  pat_double_top: boolean;
  pat_double_bottom: boolean;
  pat_hh_hl: boolean;
  pat_ll_lh: boolean;
  pat_head_shoulders: boolean;
  pat_inv_head_shoulders: boolean;
  pat_breakout_up: boolean;
  pat_breakout_down: boolean;
  pat_ascending_triangle: boolean;
  pat_descending_triangle: boolean;
  pat_symmetrical_triangle: boolean;
  swing_pct: number | null;
  projected_target: number | null;
  projected_dir: string | null;
  outcome: PatternOutcome | null;
  forward_return_pct: number | null;
  confidence: number | null;
  confidence_breakdown: ConfidenceBreakdown | null;
  pivots: PivotLevels | null;
}

export interface PatternMarker {
  ts: string;
  pattern: string;
  direction: string;
}

export interface AnalyzeResponse {
  symbol: string;
  candles: Candle[];
  latest_indicators: Indicators;
  latest_patterns: Record<string, boolean>;
  pattern_history: PatternRow[];
  insights: Insight[];
  summaries: GroupSummary[];
  fundamentals: Fundamentals | null;
  markers: PatternMarker[];
  nearest_resistance: number | null;
  nearest_support: number | null;
  resistance_levels: number[];
  support_levels: number[];
}

export interface HealthResponse {
  status: string;
  upstox: boolean;
  token_set: boolean;
}
