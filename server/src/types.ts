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

export interface StrategyResult {
  name: string;
  passed: boolean;
  failed_rules: string[];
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
  strategies: StrategyResult[];
  markers: PatternMarker[];
  nearest_resistance: number | null;
  nearest_support: number | null;
}

export interface HealthResponse {
  status: string;
  nse_server: boolean;
}

export interface StrRow {
  close: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  turnover?: number;
  [key: string]: number | boolean | null | undefined;
}
