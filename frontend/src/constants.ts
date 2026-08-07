export const COLORS = {
  bullish: "#26a69a",
  bearish: "#ef5350",
  neutral: "#ffca28",
} as const;

export const PATTERN_DIRECTIONS: Record<string, "bullish" | "bearish" | "neutral"> = {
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
