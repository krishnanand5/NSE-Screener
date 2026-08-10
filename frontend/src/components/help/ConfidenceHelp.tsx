import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, List, ListItem, ListItemText, Divider } from "@mui/material";

interface ComponentRow {
  name: string;
  weight: string;
  meaning: string;
}

const COMPONENTS: ComponentRow[] = [
  { name: "ADX × Trend", weight: "30%", meaning: "Trend strength and direction (above/below SMA200)." },
  { name: "RSI (mapped)", weight: "20%", meaning: "How far RSI sits from neutral 50." },
  { name: "MACD histogram", weight: "15%", meaning: "Sign and size of the momentum histogram." },
  { name: "Volume ratio", weight: "15%", meaning: "Volume relative to the 20-day average." },
  { name: "SuperTrend", weight: "10%", meaning: "On which side of the SuperTrend price sits." },
  { name: "Bollinger position", weight: "10%", meaning: "Where close sits within the bands (0–100% range)." },
];

const ZONES = [
  { label: "RSI", thresholds: "≥70 overbought · 50–70 bullish · 30–50 bearish · <30 oversold" },
  { label: "ADX", thresholds: "≥50 very strong · 25–50 strong · 20–25 moderate · <20 weak/choppy" },
  { label: "Volume", thresholds: ">2× high · 1–2× normal · ≤1× thin" },
];

const OUTCOMES = [
  { outcome: "Hit", meaning: "Target or nearest S/R level was reached within 10 forward bars." },
  { outcome: "Reversed", meaning: "Stop (1× ATR) or S/R level was breached against the pattern direction." },
  { outcome: "Expired", meaning: "10 forward bars passed with neither a hit nor a reversal." },
  { outcome: "Pending", meaning: "Still within the 10-bar window; outcome not yet decided." },
];

export default function ConfidenceHelp() {
  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 0.5 }}>Confidence Score</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        A weighted score from −100 to +100. Above +15 = bullish, −15 to +15 = neutral,
        below −15 = bearish. When indicator data is missing, that component is dropped
        and the remaining weights renormalize.
      </Typography>
      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ "& th": { fontWeight: 700 } }}>
              <TableCell>Component</TableCell>
              <TableCell>Weight</TableCell>
              <TableCell>Meaning</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {COMPONENTS.map((c) => (
              <TableRow key={c.name}>
                <TableCell sx={{ fontWeight: 500 }}>{c.name}</TableCell>
                <TableCell>{c.weight}</TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{c.meaning}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" sx={{ mb: 1 }}>Zone Thresholds</Typography>
      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ "& th": { fontWeight: 700 } }}>
              <TableCell>Indicator</TableCell>
              <TableCell>Thresholds</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ZONES.map((z) => (
              <TableRow key={z.label}>
                <TableCell sx={{ fontWeight: 500 }}>{z.label}</TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{z.thresholds}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" sx={{ mb: 1 }}>Pattern Outcomes</Typography>
      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ "& th": { fontWeight: 700 } }}>
              <TableCell>Outcome</TableCell>
              <TableCell>Meaning</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {OUTCOMES.map((o) => (
              <TableRow key={o.outcome}>
                <TableCell sx={{ fontWeight: 500 }}>{o.outcome}</TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{o.meaning}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" sx={{ mb: 0.5 }}>Other Terms</Typography>
      <List dense>
        <ListItem disableGutters><ListItemText primary="Support / Resistance" secondary="Nearest swing low below close (support) and swing high above close (resistance). Rendered as dashed lines on the chart." /></ListItem>
        <Divider component="li" />
        <ListItem disableGutters><ListItemText primary="Projected Target" secondary="Close ± ATR × multiplier (1.5× candlestick, 2× structural). The implied move target for a pattern bar." /></ListItem>
        <Divider component="li" />
        <ListItem disableGutters><ListItemText primary="To Swing" secondary="Percentage change from the current close to the next swing point (the nearest upcoming swing high or low)." /></ListItem>
        <Divider component="li" />
        <ListItem disableGutters><ListItemText primary="Fwd% (Forward return)" secondary="The actual percentage return from the pattern bar to the bar where the outcome was resolved (hit, reversed, or expired)." /></ListItem>
        <Divider component="li" />
        <ListItem disableGutters><ListItemText primary="52-week range" secondary="Rolling 252-bar highest high and lowest low." /></ListItem>
      </List>
    </Box>
  );
}