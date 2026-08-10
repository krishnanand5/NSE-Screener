export const OUTCOME_MAX_BARS = 10;

export const CANDLESTICK_TARGET_MULTIPLIER = 1.5;
export const STRUCTURAL_TARGET_MULTIPLIER = 2.0;

export const PATTERN_HISTORY_BARS: Record<"daily" | "weekly" | "monthly", number> = {
  daily: 20,
  weekly: 10,
  monthly: 6,
};

export function getPatternHistoryBars(timeframe: string): number {
  return PATTERN_HISTORY_BARS[timeframe as keyof typeof PATTERN_HISTORY_BARS] ?? 20;
}

export const PATTERN_DIRECTIONS: Record<string, string> = {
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

export const BULLISH_PATS = new Set([
  "pat_hammer", "pat_marubozu_bull", "pat_engulfing_bull",
  "pat_double_bottom", "pat_hh_hl", "pat_inv_head_shoulders",
  "pat_breakout_up", "pat_ascending_triangle",
]);

export const BEARISH_PATS = new Set([
  "pat_shooting_star", "pat_marubozu_bear", "pat_engulfing_bear",
  "pat_double_top", "pat_ll_lh", "pat_head_shoulders",
  "pat_breakout_down", "pat_descending_triangle",
]);

export const PAT_COLS = [
  "pat_doji", "pat_hammer", "pat_shooting_star", "pat_marubozu_bull", "pat_marubozu_bear",
  "pat_engulfing_bull", "pat_engulfing_bear", "pat_double_top", "pat_double_bottom",
  "pat_hh_hl", "pat_ll_lh", "pat_head_shoulders", "pat_inv_head_shoulders",
  "pat_breakout_up", "pat_breakout_down", "pat_ascending_triangle",
  "pat_descending_triangle", "pat_symmetrical_triangle",
];

export const STRUCTURAL_PATS = [
  "pat_double_top", "pat_double_bottom",
  "pat_hh_hl", "pat_ll_lh",
  "pat_head_shoulders", "pat_inv_head_shoulders",
  "pat_breakout_up", "pat_breakout_down",
  "pat_ascending_triangle", "pat_descending_triangle", "pat_symmetrical_triangle",
];

export function isStructuralPattern(name: string): boolean {
  return STRUCTURAL_PATS.includes(name);
}
