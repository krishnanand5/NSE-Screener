import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from "@mui/material";

interface Row {
  metric: string;
  threshold: string;
  meaning: string;
}

function Group({ title, blurb, rows }: { title: string; blurb: string; rows: Row[] }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="h6" sx={{ mb: 0.5 }}>{title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{blurb}</Typography>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow sx={{ "& th": { fontWeight: 700 } }}>
              <TableCell>Metric</TableCell>
              <TableCell>Healthy threshold</TableCell>
              <TableCell>Meaning</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.metric}>
                <TableCell sx={{ fontWeight: 500 }}>{r.metric}</TableCell>
                <TableCell>{r.threshold}</TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{r.meaning}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

const GROUPS = [
  {
    title: "Valuation",
    blurb: "How cheap or expensive the stock looks versus its earnings and book value.",
    rows: [
      { metric: "P/E (TTM)", threshold: "< 25", meaning: "Price-to-earnings. Below 25 considered cheap for this screener's filter." },
      { metric: "P/B", threshold: "< 3", meaning: "Price-to-book. Below 3 considered reasonably priced." },
    ],
  },
  {
    title: "Quality",
    blurb: "Profitability and how efficiently the company uses capital.",
    rows: [
      { metric: "ROE", threshold: "> 15%", meaning: "Return on equity — profit per unit of shareholder equity." },
      { metric: "ROCE", threshold: "> 20%", meaning: "Return on capital employed — profitability of all capital used." },
      { metric: "Net profit (TTM)", threshold: "> 0", meaning: "Trailing-twelve-month net profit; positive = profitable." },
    ],
  },
  {
    title: "Momentum",
    blurb: "How strong the current price trend is.",
    rows: [
      { metric: "RSI(14)", threshold: "50–70", meaning: "Healthy bullish momentum without being overbought." },
      { metric: "MACD histogram", threshold: "> 0", meaning: "Positive histogram = bullish momentum building." },
      { metric: "Close vs SMA200", threshold: "Above SMA200", meaning: "Trading above the 200-day average signals a long-term uptrend." },
    ],
  },
  {
    title: "Volume",
    blurb: "How active today's trading is versus normal.",
    rows: [
      { metric: "Volume ratio", threshold: "> 2", meaning: "Today's volume vs 20-day average; above 2 = heavy conviction volume." },
    ],
  },
];

export default function InsightsHelp() {
  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        The "Why this stock" card groups pass/fail checks into Valuation, Quality,
        Momentum, and Volume. Fundamentals (P/E, P/B, ROE, ROCE, net profit) come from
        Upstox; when they are unavailable the check shows "no data".
      </Typography>
      {GROUPS.map((g) => (
        <Group key={g.title} {...g} />
      ))}
    </Box>
  );
}