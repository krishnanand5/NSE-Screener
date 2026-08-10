import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from "@mui/material";

interface Row {
  indicator: string;
  parameters: string;
  meaning: string;
}

function Section({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>{title}</Typography>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow sx={{ "& th": { fontWeight: 700 } }}>
              <TableCell>Indicator</TableCell>
              <TableCell>Parameters</TableCell>
              <TableCell>What it tells you</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.indicator}>
                <TableCell sx={{ fontWeight: 500 }}>{r.indicator}</TableCell>
                <TableCell>{r.parameters}</TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{r.meaning}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

const ROWS: Record<string, Row[]> = {
  Trend: [
    { indicator: "SMA", parameters: "20 / 50 / 100 / 200 periods", meaning: "Simple Moving Average of closes. Longer SMAs describe the dominant trend; price above SMA200 = long-term uptrend." },
    { indicator: "EMA", parameters: "20 / 50 / 100 / 200 periods", meaning: "Exponential Moving Average — weights recent prices more heavily; reacts faster than SMA." },
    { indicator: "ADX", parameters: "14 periods", meaning: "Trend strength, not direction. >25 strong trend, 20–25 moderate, <20 weak/choppy." },
    { indicator: "SuperTrend", parameters: "Period 7, multiplier 3", meaning: "Trend-following line derived from ATR. Price above = uptrend, below = downtrend." },
  ],
  Momentum: [
    { indicator: "RSI", parameters: "14 periods", meaning: "Momentum, 0–100. >70 overbought, <30 oversold, 50–70 healthy bullish zone." },
    { indicator: "MACD", parameters: "12 / 26 / 9", meaning: "EMA pressure gauge. Signal-line crossovers hint at momentum shifts; histogram = MACD − signal." },
    { indicator: "MACD Signal", parameters: "9-period EMA", meaning: "Slow average of MACD; crossing above/below the MACD line marks momentum turns." },
    { indicator: "MACD Histogram", parameters: "MACD − signal", meaning: "Positive = bullish momentum building; negative = bearish." },
    { indicator: "Stochastic", parameters: "14, 3, 3", meaning: "Close vs recent high/low range. >80 overbought, <20 oversold." },
    { indicator: "Williams %R", parameters: "14 periods", meaning: "Range position of close. −20 to 0 overbought, −80 to −100 oversold." },
    { indicator: "ROC", parameters: "10 periods", meaning: "Rate of change of close over 10 bars — raw momentum reading." },
  ],
  Volatility: [
    { indicator: "Bollinger Bands", parameters: "20 periods, 2 std dev", meaning: "Channel around 20-SMA. Narrow = low volatility, wide = high; touch of upper/lower band signals strength/stretch." },
    { indicator: "ATR", parameters: "14 periods", meaning: "Average True Range — typical price move per bar. Used for stops and projected targets." },
    { indicator: "Keltner Channels", parameters: "20-period EMA, 20 ATR, ×2", meaning: "Volatility channel around an EMA; price beyond the bands signals trend strength." },
  ],
  Volume: [
    { indicator: "OBV", parameters: "Cumulative volume", meaning: "On-Balance Volume — adds volume on up days, subtracts on down days; slope confirms price trend." },
    { indicator: "Volume ratio", parameters: "Today vs 20-day avg", meaning: ">2 = heavy volume, 1–2 = normal, <1 = thin." },
  ],
  "Price Level": [
    { indicator: "52-week high / low", parameters: "Rolling 252 bars", meaning: "Highest high and lowest low over the last year of bars; context for range position." },
    { indicator: "LTP / Change %", parameters: "Latest close", meaning: "Last traded price and its percent move vs the prior close." },
  ],
};

export default function IndicatorsHelp() {
  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        All indicators are computed server-side on the daily bars (resampled for weekly/monthly timeframes).
      </Typography>
      {Object.entries(ROWS).map(([title, rows]) => (
        <Section key={title} title={title} rows={rows} />
      ))}
    </Box>
  );
}