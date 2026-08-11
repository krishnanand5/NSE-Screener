import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Box,
  Divider,
  Chip,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import type { ConfidenceBreakdown, PivotLevels } from "../types";
import { COLORS } from "../constants";
import { fmt2 } from "../format";

interface Props {
  open: boolean;
  onClose: () => void;
  date: string;
  breakdown: ConfidenceBreakdown | null;
  pivots: PivotLevels | null;
  projectedDir: string | null;
}

function contribColor(v: number): string {
  if (v > 5) return COLORS.bullish;
  if (v < -5) return COLORS.bearish;
  return "text.secondary";
}

function contribIcon(v: number): string {
  if (v > 5) return "↑";
  if (v < -5) return "↓";
  return "→";
}

export default function ConfidenceModal({ open, onClose, date, breakdown, pivots, projectedDir }: Props) {
  if (!breakdown) return null;

  const score = breakdown.totalScore ?? 0;
  const scoreColor = score > 15 ? COLORS.bullish : score < -15 ? COLORS.bearish : "text.secondary";
  const scoreIcon = score > 15 ? "↑" : score < -15 ? "↓" : "→";
  const missingCount = breakdown.components.filter((c) => !c.available).length;
  const pivotLevels = projectedDir === "down" ? (pivots ? [
    { label: "S1", value: pivots.s1 },
    { label: "S2", value: pivots.s2 },
    { label: "S3", value: pivots.s3 },
  ] : null) : (pivots ? [
    { label: "R1", value: pivots.r1 },
    { label: "R2", value: pivots.r2 },
    { label: "R3", value: pivots.r3 },
  ] : null);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Box>
          <Typography variant="h6">Confidence for {date}</Typography>
          <Typography variant="h4" sx={{ color: scoreColor, fontWeight: 700, mt: 0.5 }}>
            {score > 0 ? "+" : ""}
            {fmt2(score)}% {scoreIcon}
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        {/* Weighted Contributions */}
        <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 600 }}>
          Weighted Contributions
        </Typography>
        <Table size="small" sx={{ mb: 3 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, fontSize: "0.75rem" }}>Component</TableCell>
              <TableCell sx={{ fontWeight: 600, fontSize: "0.75rem" }}>Raw Value</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, fontSize: "0.75rem" }}>
                Contribution
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, fontSize: "0.75rem" }}>
                Weight
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {breakdown.components.map((c) => (
              <TableRow key={c.name}>
                <TableCell sx={{ fontSize: "0.8rem" }}>{c.name}</TableCell>
                <TableCell sx={{ fontSize: "0.8rem", color: c.available ? undefined : "text.disabled" }}>
                  {c.rawValue}
                  {!c.available && (
                    <Chip label="N/A" size="small" variant="outlined" sx={{ ml: 1, height: 18, fontSize: "0.65rem" }} />
                  )}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    color: contribColor(c.contribution),
                  }}
                >
                  {c.available ? `${c.contribution > 0 ? "+" : ""}${fmt2(c.contribution)}%` : "—"}
                </TableCell>
                <TableCell align="right" sx={{ fontSize: "0.8rem", color: "text.secondary" }}>
                  {fmt2(c.weight * 100)}%
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={2} sx={{ fontWeight: 700, fontSize: "0.8rem" }}>
                Total
                {missingCount > 0 && (
                  <Typography variant="caption" color="text.secondary" sx={{ ml: 1, display: "block" }}>
                    ({missingCount} indicator{missingCount > 1 ? "s" : ""} missing — weights renormalized)
                  </Typography>
                )}
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, fontSize: "0.8rem", color: scoreColor }}>
                {score > 0 ? "+" : ""}
                {fmt2(score)}%
              </TableCell>
              <TableCell />
            </TableRow>
          </TableBody>
        </Table>

        <Divider sx={{ my: 2 }} />

        {/* Raw Indicator Values */}
        <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 600 }}>
          Raw Indicator Values
        </Typography>
        <Table size="small" sx={{ mb: 3 }}>
          <TableBody>
            {breakdown.components
              .filter((c) => c.available)
              .map((c) => (
                <TableRow key={c.name}>
                  <TableCell sx={{ fontSize: "0.8rem", fontWeight: 500 }}>{c.name}</TableCell>
                  <TableCell sx={{ fontSize: "0.8rem" }}>{c.rawValue}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>

        <Divider sx={{ my: 2 }} />

        {/* Trend Context */}
        <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 600 }}>
          Trend Context
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          {breakdown.trendContext.closeVsSma200 && (
            <Chip label={breakdown.trendContext.closeVsSma200} size="small" variant="outlined" />
          )}
          {breakdown.trendContext.priceVsSuperTrend && (
            <Chip label={breakdown.trendContext.priceVsSuperTrend} size="small" variant="outlined" />
          )}
          {breakdown.trendContext.adxLevel && (
            <Chip label={breakdown.trendContext.adxLevel} size="small" variant="outlined" />
          )}
          {breakdown.trendContext.volumeContext && (
            <Chip label={breakdown.trendContext.volumeContext} size="small" variant="outlined" />
          )}
        </Box>

        {pivotLevels && (
          <>
            <Divider sx={{ my: 2 }} />

            {/* Pivot Levels */}
            <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 600 }}>
              Pivot Levels ({projectedDir === "down" ? "Breakdown Targets" : "Breakout Targets"})
            </Typography>
            <Table size="small">
              <TableBody>
                {pivotLevels.map((lvl) => (
                  <TableRow key={lvl.label}>
                    <TableCell sx={{ fontSize: "0.8rem", fontWeight: 500, width: 80 }}>{lvl.label}</TableCell>
                    <TableCell sx={{ fontSize: "0.8rem", color: "text.secondary" }}>
                      ₹{fmt2(lvl.value)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
