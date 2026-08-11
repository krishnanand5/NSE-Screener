import { useState } from "react";
import {
  Box, Chip, Stack, Typography, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Button,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import VisibilityIcon from "@mui/icons-material/Visibility";
import type { PatternRow, Candle, PatternMarker } from "../types";
import { COLORS, PATTERN_DIRECTIONS } from "../constants";
import { fmt2 } from "../format";
import PatternChartModal from "./PatternChartModal";
import ConfidenceModal from "./ConfidenceModal";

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
  const [confidenceRow, setConfidenceRow] = useState<PatternRow | null>(null);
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
            label={fmt2(nearestResistance)}
            color="error"
            size="small"
            variant="outlined"
          />
        )}
        {nearestSupport != null && (
          <Chip
            icon={<Typography sx={{ fontSize: "0.7rem" }}>S</Typography>}
            label={fmt2(nearestSupport)}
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
                Confidence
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
                      <TableCell key={label} sx={{ fontSize: "0.75rem", textAlign: "center", px: 0.5, color: fired ? COLORS[dir] : "text.disabled" }}>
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
                  <TableCell
                    sx={{
                      fontSize: "0.75rem",
                      textAlign: "center",
                      px: 0.5,
                      fontWeight: row.confidence != null ? 600 : undefined,
                      color: row.confidence != null ? (row.confidence > 15 ? COLORS.bullish : row.confidence < -15 ? COLORS.bearish : "text.secondary") : "text.disabled",
                      cursor: row.confidence != null ? "pointer" : "default",
                      "&:hover": row.confidence != null ? { bgcolor: "action.hover" } : {},
                    }}
                    onClick={() => row.confidence != null && setConfidenceRow(row)}
                  >
                    {row.confidence != null ? `${row.confidence > 0 ? "+" : ""}${fmt2(row.confidence)}% ${row.confidence > 15 ? "↑" : row.confidence < -15 ? "↓" : "→"}` : "—"}
                  </TableCell>
                  <TableCell sx={{ fontSize: "0.75rem", textAlign: "right", color: row.swing_pct != null ? (row.swing_pct > 0 ? COLORS.bullish : COLORS.bearish) : "text.disabled" }}>
                    {row.swing_pct != null ? `${row.swing_pct > 0 ? "+" : ""}${fmt2(row.swing_pct)}%` : "—"}
                  </TableCell>
                  <TableCell sx={{ fontSize: "0.75rem", textAlign: "right", color: row.forward_return_pct != null ? (row.forward_return_pct >= 0 ? COLORS.bullish : COLORS.bearish) : "text.disabled" }}>
                    {row.forward_return_pct != null ? `${row.forward_return_pct > 0 ? "+" : ""}${fmt2(row.forward_return_pct)}%` : "—"}
                  </TableCell>
                  <TableCell sx={{ fontSize: "0.75rem", textAlign: "right", color: row.projected_target != null ? (row.projected_dir === "up" ? COLORS.bullish : COLORS.bearish) : "text.disabled" }}>
                    {row.projected_target != null ? fmt2(row.projected_target) : "—"}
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

      <ConfidenceModal
        open={!!confidenceRow}
        onClose={() => setConfidenceRow(null)}
        date={confidenceRow?.ts ?? ""}
        breakdown={confidenceRow?.confidence_breakdown ?? null}
        pivots={confidenceRow?.pivots ?? null}
        projectedDir={confidenceRow?.projected_dir ?? null}
      />
    </Box>
  );
}
