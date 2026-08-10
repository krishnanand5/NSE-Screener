import { useState, useEffect, useCallback, useMemo } from "react";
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
  IconButton,
  Button,
} from "@mui/material";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import SettingsIcon from "@mui/icons-material/Settings";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";

import SymbolInput from "./components/SymbolInput";
import PriceChart from "./components/PriceChart";
import MetricsPanel from "./components/MetricsPanel";
import PatternSection from "./components/PatternSection";
import InsightsCard from "./components/InsightsCard";
import ChartSettingsDialog, { PatternFilters } from "./components/ChartSettingsDialog";
import SettingsDialog from "./components/SettingsDialog";
import HelpDialog from "./components/HelpDialog";
import WatchlistPanel from "./components/WatchlistPanel";
import { useWatchlist } from "./hooks/useWatchlist";

import { analyzeSymbol, checkHealth } from "./api";
import type { AnalyzeResponse, HealthResponse } from "./types";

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
  const [appSettingsOpen, setAppSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthErr, setHealthErr] = useState(false);
  const [currentSymbol, setCurrentSymbol] = useState("TCS");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const watchlist = useWatchlist();

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const h = await checkHealth();
        if (!cancelled) {
          setHealth(h);
          setHealthErr(false);
        }
      } catch {
        if (!cancelled) setHealthErr(true);
      }
    };
    poll();
    const id = setInterval(poll, 3000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const handleAnalyze = useCallback(async (symbol: string, years: number, timeframe: string) => {
    setCurrentSymbol(symbol);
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
          <Box sx={{ flexGrow: 1 }} />
          <IconButton color="inherit" onClick={() => setDrawerOpen(true)}>
            <BookmarkBorderIcon />
          </IconButton>
          <IconButton color="inherit" onClick={() => setHelpOpen(true)}>
            <HelpOutlineIcon />
          </IconButton>
          <IconButton color="inherit" onClick={() => setAppSettingsOpen(true)}>
            <SettingsIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Stack spacing={3}>
          <SymbolInput
            onAnalyze={handleAnalyze}
            loading={loading}
            value={currentSymbol}
            onValueChange={setCurrentSymbol}
          />

          {healthErr && !health && (
            <Alert severity="info">Connecting to server…</Alert>
          )}

          {health && !health.token_set && (
            <Alert
              severity="warning"
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => setAppSettingsOpen(true)}
                >
                  Set token
                </Button>
              }
            >
              No Upstox Analytics Token configured.
            </Alert>
          )}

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

      <SettingsDialog
        open={appSettingsOpen}
        onClose={() => setAppSettingsOpen(false)}
        onTokenSaved={() => setHealthErr(false)}
      />

      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />

      <WatchlistPanel
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        currentSymbol={currentSymbol}
        onSelectSymbol={(sym: string) => {
          setCurrentSymbol(sym);
          handleAnalyze(sym, 2, "daily");
        }}
        watchlist={watchlist}
      />
    </Box>
  );
}
