import { useState, useEffect, useRef } from "react";
import {
  Autocomplete,
  TextField,
  Button,
  Stack,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Typography,
  Box,
} from "@mui/material";
import { searchSymbols, validateSymbol } from "../api";
import type { SearchHit } from "../api";

interface Props {
  onAnalyze: (symbol: string, years: number, timeframe: string) => void;
  loading: boolean;
  value?: string;
  onValueChange?: (symbol: string) => void;
}

const TIMEFRAMES = ["daily", "weekly", "monthly"];

export default function SymbolInput({ onAnalyze, loading, value, onValueChange }: Props) {
  const [internalSymbol, setInternalSymbol] = useState("TCS");
  const symbol = value ?? internalSymbol;
  const setSymbol = onValueChange ?? setInternalSymbol;
  const [years, setYears] = useState(2);
  const [timeframe, setTimeframe] = useState("daily");
  const [error, setError] = useState<string | null>(null);
  const [options, setOptions] = useState<SearchHit[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (value !== undefined) {
      setInternalSymbol(value);
    }
  }, [value]);

  const handleSearch = (input: string) => {
    clearTimeout(timerRef.current);
    const q = input.trim().toUpperCase();
    if (q.length < 2) {
      setOptions([]);
      return;
    }
    setSearchLoading(true);
    timerRef.current = setTimeout(async () => {
      const results = await searchSymbols(q);
      setOptions(results);
      setSearchLoading(false);
    }, 300);
  };

  const handleSubmit = async () => {
    const sym = symbol.trim().toUpperCase();
    if (!sym) return;
    setError(null);
    const result = await validateSymbol(sym);
    if (!result.valid) {
      setError(`"${sym}" is not a valid NSE/BSE symbol`);
      return;
    }
    onAnalyze(sym, years, timeframe);
  };

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  return (
    <Stack direction="column" spacing={1}>
      <Stack direction="row" spacing={2} alignItems="center">
        <Autocomplete
          freeSolo
          options={options}
          getOptionLabel={(opt) => (typeof opt === "string" ? opt : opt.symbol)}
          loading={searchLoading}
          value={symbol}
          onInputChange={(_, val) => {
            setSymbol(val.toUpperCase());
            setError(null);
            handleSearch(val);
          }}
          onChange={(_, val) => {
            if (val && typeof val !== "string") {
              setSymbol(val.symbol);
              onAnalyze(val.symbol, years, timeframe);
            }
          }}
          renderOption={(props, opt) => (
            <Box component="li" {...props} key={opt.symbol}>
              <span>
                <b>{opt.symbol}</b> <small>({opt.exchange})</small> — {opt.name}
              </span>
            </Box>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Stock Symbol"
              variant="outlined"
              size="small"
              error={!!error}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              sx={{ width: 260 }}
            />
          )}
          sx={{ width: 260 }}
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
