import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
} from "@mui/material";
import type { StrategyResult } from "../types";

interface Props {
  strategies: StrategyResult[];
}

export default function StrategyResults({ strategies }: Props) {
  if (!strategies.length) return null;

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        Strategy Evaluation
      </Typography>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600 }}>Strategy</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Result</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Failed Rules</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {strategies.map((s) => (
              <TableRow
                key={s.name}
                sx={{
                  bgcolor: s.passed ? "rgba(38,166,154,0.08)" : "rgba(239,83,80,0.06)",
                }}
              >
                <TableCell sx={{ fontWeight: 500 }}>
                  {s.name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                </TableCell>
                <TableCell>
                  <Chip
                    label={s.passed ? "PASS" : "FAIL"}
                    color={s.passed ? "success" : "error"}
                    size="small"
                    variant="outlined"
                  />
                </TableCell>
                <TableCell sx={{ fontSize: "0.8rem", color: "text.secondary" }}>
                  {s.failed_rules.length
                    ? s.failed_rules.map((r) => (
                        <code key={r} style={{ marginRight: 8 }}>
                          {r}
                        </code>
                      ))
                    : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
