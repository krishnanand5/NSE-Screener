import {
  Box,
  Typography,
  Stack,
  Chip,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@mui/material";
import type { Insight, GroupSummary } from "../types";

interface Props {
  insights: Insight[];
  summaries: GroupSummary[];
}

function fmtValue(v: number): string {
  return v % 1 === 0 ? String(v) : v.toFixed(2);
}

export default function InsightsCard({ insights, summaries }: Props) {
  if (!insights.length) return null;

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        Why this stock
      </Typography>
      <Stack spacing={2}>
        {summaries.map((s) => {
          const checks = insights.filter((i) => i.group === s.group);
          const allPass = s.passed === s.total;
          const nonePass = s.passed === 0;
          return (
            <Card key={s.group} variant="outlined">
              <CardContent sx={{ py: 1.5, "&:last-child": { pb: 1.5 } }}>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  sx={{ mb: 0.5 }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {s.label}
                  </Typography>
                  <Chip
                    label={`${s.passed}/${s.total} pass`}
                    size="small"
                    variant="outlined"
                    color={allPass ? "success" : nonePass ? "error" : "warning"}
                  />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  {s.takeaway}
                </Typography>
                <Table size="small">
                  <TableBody>
                    {checks.map((c) => (
                      <TableRow key={c.key} sx={{ "&:last-child td": { border: 0 } }}>
                        <TableCell sx={{ px: 0 }}>{c.label}</TableCell>
                        <TableCell sx={{ px: 1, fontWeight: 500 }}>
                          {c.value != null ? fmtValue(c.value) : "—"}
                        </TableCell>
                        <TableCell sx={{ px: 0, fontSize: "0.8rem", color: "text.secondary" }}>
                          {c.threshold}
                        </TableCell>
                        <TableCell align="right" sx={{ px: 0 }}>
                          <Chip
                            label={c.pass ? "PASS" : "FAIL"}
                            size="small"
                            color={c.pass ? "success" : "error"}
                            variant="outlined"
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );
        })}
      </Stack>
    </Box>
  );
}
