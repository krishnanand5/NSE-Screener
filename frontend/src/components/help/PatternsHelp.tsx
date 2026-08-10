import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from "@mui/material";

interface Row {
  pattern: string;
  direction: string;
  signals: string;
}

function PatternTable({ rows }: { rows: Row[] }) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow sx={{ "& th": { fontWeight: 700 } }}>
            <TableCell>Pattern</TableCell>
            <TableCell>Direction</TableCell>
            <TableCell>Signals</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.pattern}>
              <TableCell sx={{ fontWeight: 500 }}>{r.pattern}</TableCell>
              <TableCell>{r.direction}</TableCell>
              <TableCell sx={{ color: "text.secondary" }}>{r.signals}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

const CANDLESTICKS: Row[] = [
  { pattern: "Doji", direction: "Neutral", signals: "Body nearly zero vs the range — open and close almost equal; indecision." },
  { pattern: "Hammer", direction: "Bullish", signals: "Long lower wick, small body near the top, after a decline — sellers pushed down but buyers reclaimed." },
  { pattern: "Shooting Star", direction: "Bearish", signals: "Long upper wick, small body near the bottom, after a rise — buyers pushed up but sellers reclaimed." },
  { pattern: "Marubozu Bull", direction: "Bullish", signals: "Full-bodied bullish candle with almost no wicks — buyers dominated the whole bar." },
  { pattern: "Marubozu Bear", direction: "Bearish", signals: "Full-bodied bearish candle with almost no wicks — sellers dominated the whole bar." },
  { pattern: "Engulfing Bull", direction: "Bullish", signals: "Bullish body engulfs the prior bearish body — sentiment flip higher." },
  { pattern: "Engulfing Bear", direction: "Bearish", signals: "Bearish body engulfs the prior bullish body — sentiment flip lower." },
];

const STRUCTURAL: Row[] = [
  { pattern: "Double Top", direction: "Bearish", signals: "Two swing highs near the same level; a close below the valley between them breaks it." },
  { pattern: "Double Bottom", direction: "Bullish", signals: "Two swing lows near the same level; a close above the peak between them confirms it." },
  { pattern: "HH/HL (UpTrend)", direction: "Bullish", signals: "Rising sequence of swing highs and lows — higher highs, higher lows." },
  { pattern: "LL/LH (DnTrend)", direction: "Bearish", signals: "Falling sequence of swing highs and lows — lower highs, lower lows." },
  { pattern: "Head & Shoulders", direction: "Bearish", signals: "Three highs: middle (head) above two similar shoulders; a close below the neckline confirms." },
  { pattern: "Inverse H&S", direction: "Bullish", signals: "Mirror image with three lows; a close above the neckline confirms." },
  { pattern: "Ascending Triangle", direction: "Bullish", signals: "Flat resistance, rising support — squeeze resolving upward." },
  { pattern: "Descending Triangle", direction: "Bearish", signals: "Flat support, falling resistance — squeeze resolving downward." },
  { pattern: "Symmetrical Triangle", direction: "Neutral", signals: "Falling peaks, rising troughs — consolidation; breaks either way." },
  { pattern: "Breakout (up / down)", direction: "Bullish / Bearish", signals: "Any bullish or bearish pattern firing within the last 5 bars — aggregated confirmation." },
];

export default function PatternsHelp() {
  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 1 }}>Candlestick Patterns</Typography>
      <PatternTable rows={CANDLESTICKS} />
      <Typography variant="h6" sx={{ mt: 3, mb: 1 }}>Structural Patterns</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Structural patterns use an 11-bar swing window (order 5) to find swing highs/lows,
        then compare their geometry. Triangles are detected with local peaks/troughs.
      </Typography>
      <PatternTable rows={STRUCTURAL} />
    </Box>
  );
}