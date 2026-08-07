import { useState } from "react";
import {
  TextField,
  Button,
  Stack,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Typography,
} from "@mui/material";
import { validateSymbol } from "../api";

interface Props {
  onAnalyze: (symbol: string, years: number, timeframe: string) => void;
  loading: boolean;
}

const TIMEFRAMES = ["daily", "weekly", "monthly"];

export default function SymbolInput({ onAnalyze, loading }: Props) {
  const [symbol, setSymbol] = useState("TCS");
  const [years, setYears] = useState(2);
  const [timeframe, setTimeframe] = useState("daily");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const sym = symbol.trim().toUpperCase();
    if (!sym) return;
    setError(null);
    const result = await validateSymbol(sym);
    if (!result.valid) {
      setError(`"${sym}" is not a valid NSE symbol`);
      return;
    }
    onAnalyze(sym, years, timeframe);
  };

  return (
    <Stack direction="column" spacing={1}>
      <Stack direction="row" spacing={2} alignItems="center">
        <TextField
          label="Stock Symbol"
          variant="outlined"
          size="small"
          value={symbol}
          onChange={(e) => { setSymbol(e.target.value.toUpperCase()); setError(null); }}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          error={!!error}
          sx={{ width: 180 }}
        />
        <FormControl size="small" sx={{ width: 120 }}>
          <InputLabel>Lookback</InputLabel>
          <Select
            value={years}
            label="Lookback"
            onChange={(e) => setYears(Number(e.target.value))}
          >
            {[
              { label: "1 month", value: 0.083 },
              { label: "3 months", value: 0.25 },
              { label: "1 year", value: 1 },
              { label: "2 years", value: 2 },
              { label: "3 years", value: 3 },
              { label: "5 years", value: 5 },
            ].map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ width: 120 }}>
          <InputLabel>Timeframe</InputLabel>
          <Select
            value={timeframe}
            label="Timeframe"
            onChange={(e) => setTimeframe(e.target.value)}
          >
            {TIMEFRAMES.map((tf) => (
              <MenuItem key={tf} value={tf}>
                {tf.charAt(0).toUpperCase() + tf.slice(1)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading || !symbol.trim()}
        >
          {loading ? "Analysing…" : "Analyse"}
        </Button>
      </Stack>
      {error && (
        <Typography variant="caption" color="error" sx={{ ml: 1 }}>
          {error}
        </Typography>
      )}
    </Stack>
  );
}
