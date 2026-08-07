import { useState, useCallback, useMemo } from "react";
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
} from "@mui/material";
import ShowChartIcon from "@mui/icons-material/ShowChart";

import SymbolInput from "./components/SymbolInput";
import PriceChart from "./components/PriceChart";
import MetricsPanel from "./components/MetricsPanel";
import PatternSection from "./components/PatternSection";
import InsightsCard from "./components/InsightsCard";
import ChartSettingsDialog, { PatternFilters } from "./components/ChartSettingsDialog";

import { analyzeSymbol } from "./api";
import type { AnalyzeResponse } from "./types";

const DEFAULT_FILTERS: PatternFilters = {
  candlestick: false,
  structural: false,
  triangle: false,
  breakout: false,
};

export default function App() {
  const [data, setData] = useState<AnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [patternFilters, setPatternFilters] = useState<PatternFilters>(DEFAULT_FILTERS);
  const [showSR, setShowSR] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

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

  const filteredMarkers = useMemo(() => {
    if (!data) return [];
    return data.markers.filter((m) => {
      const group = (
        m.pattern.startsWith("pat_doji") || m.pattern.startsWith("pat_hammer") ||
        m.pattern.startsWith("pat_shooting") || m.pattern.startsWith("pat_marubozu") ||
        m.pattern.startsWith("pat_engulfing")
      ) ? "candlestick" as const : (
        m.pattern.startsWith("pat_double") || m.pattern.startsWith("pat_hh") ||
        m.pattern.startsWith("pat_ll") || m.pattern.startsWith("pat_head") ||
        m.pattern.startsWith("pat_inv")
      ) ? "structural" as const : (
        m.pattern.includes("triangle")
      ) ? "triangle" as const : "breakout" as const;
      return patternFilters[group];
    });
  }, [data, patternFilters]);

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
                <PriceChart
                  candles={data.candles}
                  markers={data.markers}
                  patternFilters={patternFilters}
                  showSR={showSR}
                  resistanceLevels={data.resistance_levels ?? []}
                  supportLevels={data.support_levels ?? []}
                  onOpenSettings={() => setSettingsOpen(true)}
                />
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

              <InsightsCard insights={data.insights} summaries={data.summaries} />
            </>
          )}
        </Stack>
      </Container>

      <ChartSettingsDialog
        open={settingsOpen}
        filters={patternFilters}
        showSR={showSR}
        onClose={() => setSettingsOpen(false)}
        onFiltersChange={setPatternFilters}
        onShowSRChange={setShowSR}
      />
    </Box>
  );
}
