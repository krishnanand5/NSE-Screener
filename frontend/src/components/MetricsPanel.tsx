import { Card, CardContent, Stack, Typography, Box } from "@mui/material";
import type { Candle, Indicators } from "../types";
import { fmt2 } from "../format";

interface Props {
  candles: Candle[];
  indicators: Indicators;
}

function Metric({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <Card variant="outlined" sx={{ minWidth: 120, flex: 1 }}>
      <CardContent sx={{ py: 1.5, "&:last-child": { pb: 1.5 } }}>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h6" sx={{ fontWeight: 600, color }}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
}

export default function MetricsPanel({
  candles,
  indicators,
}: Props) {
  if (!candles.length || !indicators.close) return null;

  const close = indicators.close;
  const prev = candles.length > 1 ? candles[candles.length - 2].close : close;
  const changePct = ((close - prev) / prev) * 100;
  const changeColor = changePct >= 0 ? "#26a69a" : "#ef5350";

  const aboveSma200 =
    indicators.sma_200 != null ? (close >= indicators.sma_200 ? "Yes" : "No") : "—";

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        Key Metrics
      </Typography>
      <Stack direction="row" flexWrap="wrap" gap={1}>
        <Metric label="LTP" value={`₹${fmt2(close)}`} color={changeColor} />
        <Metric
          label="Change"
          value={`${changePct >= 0 ? "+" : ""}${fmt2(changePct)}%`}
          color={changeColor}
        />
        <Metric
          label="RSI(14)"
          value={indicators.rsi_14 != null ? fmt2(indicators.rsi_14) : "—"}
        />
        <Metric label="MACD" value={indicators.macd != null ? fmt2(indicators.macd) : "—"} />
        <Metric label="ADX(14)" value={indicators.adx_14 != null ? fmt2(indicators.adx_14) : "—"} />
        <Metric label="ATR(14)" value={indicators.atr_14 != null ? fmt2(indicators.atr_14) : "—"} />
          <Metric
            label="Vol / 20MA"
            value={indicators.vol_ratio_20 != null ? fmt2(indicators.vol_ratio_20) + "x" : "—"}
          />
        <Metric label="Above SMA200" value={aboveSma200} />
        <Metric
          label="52W High"
          value={indicators.hi_52w != null ? `₹${fmt2(indicators.hi_52w)}` : "—"}
        />
        <Metric
          label="52W Low"
          value={indicators.lo_52w != null ? `₹${fmt2(indicators.lo_52w)}` : "—"}
        />
      </Stack>
    </Box>
  );
}
