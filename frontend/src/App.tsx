import { useState, useCallback } from "react";
import {
  Container,
  AppBar,
  Toolbar,
  Typography,
  Box,
  CircularProgress,
  Alert,
  Divider,
  Stack,
  FormControlLabel,
  Switch,
} from "@mui/material";
import ShowChartIcon from "@mui/icons-material/ShowChart";

import SymbolInput from "./components/SymbolInput";
import PriceChart from "./components/PriceChart";
import MetricsPanel from "./components/MetricsPanel";
import PatternSection from "./components/PatternSection";
import StrategyResults from "./components/StrategyResults";

import { analyzeSymbol } from "./api";
import type { AnalyzeResponse } from "./types";

export default function App() {
  const [data, setData] = useState<AnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMarkers, setShowMarkers] = useState(false);

  const handleAnalyze = useCallback(async (symbol: string, years: number, timeframe: string) => {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const result = await analyzeSymbol(symbol, years, timeframe);
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <Box sx={{ bgcolor: "background.default", minHeight: "100vh" }}>
      <AppBar position="static" elevation={0}>
        <Toolbar>
          <ShowChartIcon sx={{ mr: 1 }} />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            NSE Screener
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Stack spacing={3}>
          <SymbolInput onAnalyze={handleAnalyze} loading={loading} />

          {error && <Alert severity="error">{error}</Alert>}

          {loading && (
            <Box sx={{ textAlign: "center", py: 8 }}>
              <CircularProgress />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Fetching data and computing indicators…
              </Typography>
            </Box>
          )}

          {data && (
            <>
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                {data.symbol}
              </Typography>

              <Box>
                <FormControlLabel
                  control={<Switch size="small" checked={showMarkers} onChange={(_, v) => setShowMarkers(v)} />}
                  label="Pattern markers"
                  sx={{ mb: 0.5 }}
                />
                <PriceChart candles={data.candles} markers={showMarkers ? data.markers : []} />
              </Box>

              <MetricsPanel
                candles={data.candles}
                indicators={data.latest_indicators}
              />

              <Divider />

              <PatternSection
                latestPatterns={data.latest_patterns}
                patternHistory={data.pattern_history}
                candles={data.candles}
                markers={data.markers}
                nearestResistance={data.nearest_resistance}
                nearestSupport={data.nearest_support}
              />

              <Divider />

              <StrategyResults strategies={data.strategies} />
            </>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
