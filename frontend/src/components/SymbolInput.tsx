import { useState } from "react";
import {
  TextField,
  Button,
  Stack,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from "@mui/material";

interface Props {
  onAnalyze: (symbol: string, years: number, timeframe: string) => void;
  loading: boolean;
}

const TIMEFRAMES = ["daily", "weekly", "monthly"];

export default function SymbolInput({ onAnalyze, loading }: Props) {
  const [symbol, setSymbol] = useState("TCS");
  const [years, setYears] = useState(2);
  const [timeframe, setTimeframe] = useState("daily");

  return (
    <Stack direction="row" spacing={2} alignItems="center">
      <TextField
        label="Stock Symbol"
        variant="outlined"
        size="small"
        value={symbol}
        onChange={(e) => setSymbol(e.target.value.toUpperCase())}
        onKeyDown={(e) => e.key === "Enter" && onAnalyze(symbol, years, timeframe)}
        sx={{ width: 180 }}
      />
      <FormControl size="small" sx={{ width: 120 }}>
        <InputLabel>Lookback</InputLabel>
        <Select
          value={years}
          label="Lookback"
          onChange={(e) => setYears(Number(e.target.value))}
        >
          {[1, 2, 3, 5].map((y) => (
            <MenuItem key={y} value={y}>
              {y} year{y > 1 ? "s" : ""}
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
        onClick={() => onAnalyze(symbol, years, timeframe)}
        disabled={loading || !symbol.trim()}
      >
        {loading ? "Analysing…" : "Analyse"}
      </Button>
    </Stack>
  );
}
