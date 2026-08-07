import { useState } from "react";
import {
  Box, Chip, Stack, Typography, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Button,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import VisibilityIcon from "@mui/icons-material/Visibility";
import type { PatternRow, Candle, PatternMarker } from "../types";
import PatternChartModal from "./PatternChartModal";

interface Props {
  latestPatterns: Record<string, boolean>;
  patternHistory: PatternRow[];
  candles: Candle[];
  markers: PatternMarker[];
  nearestResistance: number | null;
  nearestSupport: number | null;
}

const PATTERN_LABELS: Record<string, string> = {
  pat_doji: "Doji",
  pat_hammer: "Hammer",
  pat_shooting_star: "SStar",
  pat_marubozu_bull: "MBull",
  pat_marubozu_bear: "MBear",
  pat_engulfing_bull: "EngulfB",
  pat_engulfing_bear: "EngulfR",
  pat_double_top: "DblTop",
  pat_double_bottom: "DblBot",
  pat_hh_hl: "UpTr",
  pat_ll_lh: "DnTr",
  pat_head_shoulders: "H&S",
  pat_inv_head_shoulders: "iH&S",
  pat_breakout_up: "BkUp",
  pat_breakout_down: "BkDn",
  pat_ascending_triangle: "Asc△",
  pat_descending_triangle: "Desc△",
  pat_symmetrical_triangle: "Sym△",
};

const PATTERN_DIRECTIONS: Record<string, "bullish" | "bearish" | "neutral"> = {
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

const PATTERN_COLORS: Record<string, string> = {
  bullish: "#26a69a",
  bearish: "#ef5350",
  neutral: "#ffca28",
};

const OUTCOME_META: Record<string, { label: string; color: "success" | "error" | "warning" | "default" }> = {
  hit: { label: "Hit", color: "success" },
  reversed: { label: "Reversed", color: "error" },
  pending: { label: "Pending", color: "warning" },
  expired: { label: "Expired", color: "default" },
};

export default function PatternSection({
  latestPatterns,
  patternHistory,
  candles,
  markers,
  nearestResistance,
  nearestSupport,
}: Props) {
  const [chartRow, setChartRow] = useState<PatternRow | null>(null);
  const fired = Object.entries(latestPatterns).filter(([, v]) => v);
  const activeCols = [...new Set(patternHistory.flatMap((r) =>
    Object.entries(PATTERN_LABELS).filter(([k]) => (r as any)[k]).map(([, v]) => v)
  ))];

  const candleMap = new Map(candles.map((c) => [c.ts, c]));

  return (
    <Box>
      {/* S/R bar */}
      <Stack direction="row" spacing={3} sx={{ mb: 1.5 }}>
        {nearestResistance != null && (
          <Chip
            icon={<Typography sx={{ fontSize: "0.7rem" }}>R</Typography>}
            label={`${nearestResistance.toFixed(1)}`}
            color="error"
            size="small"
            variant="outlined"
          />
        )}
        {nearestSupport != null && (
          <Chip
            icon={<Typography sx={{ fontSize: "0.7rem" }}>S</Typography>}
            label={`${nearestSupport.toFixed(1)}`}
            color="success"
            size="small"
            variant="outlined"
          />
        )}
      </Stack>

      {/* Latest patterns chips */}
      <Typography variant="subtitle2" gutterBottom>
        Patterns
      </Typography>
      {fired.length > 0 ? (
        <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ mb: 2 }}>
          {fired.map(([key]) => (
            <Chip
              key={key}
              icon={<CheckCircleIcon />}
              label={PATTERN_LABELS[key] ?? key}
              color="success"
              size="small"
              variant="outlined"
            />
          ))}
        </Stack>
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          No patterns on latest bar.
        </Typography>
      )}

      {/* History table */}
      <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: "block" }}>
        Last {patternHistory.length} bars
      </Typography>
      <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 320 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, position: "sticky", top: 0, bgcolor: "background.paper" }}>
                Date
              </TableCell>
              {activeCols.map((label) => (
                <TableCell key={label} sx={{ fontWeight: 600, fontSize: "0.7rem", px: 0.5, position: "sticky", top: 0, bgcolor: "background.paper" }}>
                  {label}
                </TableCell>
              ))}
              <TableCell sx={{ fontWeight: 600, fontSize: "0.7rem", position: "sticky", top: 0, bgcolor: "background.paper" }}>
                Outcome
              </TableCell>
              <TableCell sx={{ fontWeight: 600, fontSize: "0.7rem", position: "sticky", top: 0, bgcolor: "background.paper" }}>
                To Swing
              </TableCell>
              <TableCell sx={{ fontWeight: 600, fontSize: "0.7rem", position: "sticky", top: 0, bgcolor: "background.paper" }}>
                Fwd%
              </TableCell>
              <TableCell sx={{ fontWeight: 600, fontSize: "0.7rem", position: "sticky", top: 0, bgcolor: "background.paper" }}>
                Potential Target
              </TableCell>
              <TableCell sx={{ fontWeight: 600, fontSize: "0.7rem", position: "sticky", top: 0, bgcolor: "background.paper" }}>
                Chart
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {patternHistory.map((row) => {
              const hasAny = activeCols.some((l) => (row as any)[Object.keys(PATTERN_LABELS).find((k) => PATTERN_LABELS[k] === l)!]);
              return (
                <TableRow key={row.ts} sx={{ opacity: hasAny ? 1 : 0.55 }}>
                  <TableCell sx={{ fontSize: "0.75rem", whiteSpace: "nowrap" }}>
                    {row.ts}
                  </TableCell>
                  {activeCols.map((label) => {
                    const key = Object.keys(PATTERN_LABELS).find((k) => PATTERN_LABELS[k] === label)!;
                    const fired = (row as any)[key];
                    const dir = PATTERN_DIRECTIONS[key] ?? "neutral";
                    return (
                      <TableCell key={label} sx={{ fontSize: "0.75rem", textAlign: "center", px: 0.5, color: fired ? PATTERN_COLORS[dir] : "text.disabled" }}>
                        {fired ? "✓" : "·"}
                      </TableCell>
                    );
                  })}
                  <TableCell sx={{ fontSize: "0.75rem", textAlign: "center", px: 0.5 }}>
                    {row.outcome && OUTCOME_META[row.outcome] ? (
                      <Chip
                        label={OUTCOME_META[row.outcome].label}
                        size="small"
                        color={OUTCOME_META[row.outcome].color}
                        variant="outlined"
                      />
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell sx={{ fontSize: "0.75rem", textAlign: "right", color: row.swing_pct != null ? (row.swing_pct > 0 ? "#26a69a" : "#ef5350") : "text.disabled" }}>
                    {row.swing_pct != null ? `${row.swing_pct > 0 ? "+" : ""}${row.swing_pct.toFixed(1)}%` : "—"}
                  </TableCell>
                  <TableCell sx={{ fontSize: "0.75rem", textAlign: "right", color: row.forward_return_pct != null ? (row.forward_return_pct >= 0 ? "#26a69a" : "#ef5350") : "text.disabled" }}>
                    {row.forward_return_pct != null ? `${row.forward_return_pct > 0 ? "+" : ""}${row.forward_return_pct.toFixed(1)}%` : "—"}
                  </TableCell>
                  <TableCell sx={{ fontSize: "0.75rem", textAlign: "right", color: row.projected_target != null ? (row.projected_dir === "up" ? "#26a69a" : "#ef5350") : "text.disabled" }}>
                    {row.projected_target != null ? row.projected_target.toFixed(1) : "—"}
                  </TableCell>
                  <TableCell>
                    {hasAny && candleMap.has(row.ts) && (
                      <Button size="small" sx={{ minWidth: 0, px: 0.5 }} onClick={() => setChartRow(row)}>
                        <VisibilityIcon fontSize="small" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {chartRow && (
        <PatternChartModal
          row={chartRow}
          candles={candles}
          nearestResistance={nearestResistance}
          nearestSupport={nearestSupport}
          onClose={() => setChartRow(null)}
        />
      )}
    </Box>
  );
}
