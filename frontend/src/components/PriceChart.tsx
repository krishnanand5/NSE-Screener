import { useEffect, useRef } from "react";
import { createChart, ColorType, IChartApi } from "lightweight-charts";
import { Box, IconButton } from "@mui/material";
import SettingsIcon from "@mui/icons-material/Settings";
import type { Candle, PatternMarker } from "../types";
import type { PatternFilters } from "./ChartSettingsDialog";

interface Props {
  candles: Candle[];
  markers?: PatternMarker[];
  patternFilters: PatternFilters;
  showSR: boolean;
  resistanceLevels: number[];
  supportLevels: number[];
  onOpenSettings: () => void;
}

const MARKER_STYLES: Record<string, { position: "aboveBar" | "belowBar" | "inBar"; shape: "arrowUp" | "arrowDown" | "circle"; color: string }> = {
  bullish: { position: "belowBar", shape: "arrowUp", color: "#26a69a" },
  bearish: { position: "aboveBar", shape: "arrowDown", color: "#ef5350" },
  neutral: { position: "inBar", shape: "circle", color: "#ffd54f" },
};

const PATTERN_SHORT: Record<string, string> = {
  pat_doji: "Doji",
  pat_hammer: "Hammer",
  pat_shooting_star: "SStar",
  pat_marubozu_bull: "MBull",
  pat_marubozu_bear: "MBear",
  pat_engulfing_bull: "Engulf",
  pat_engulfing_bear: "Engulf",
  pat_double_top: "DblTop",
  pat_double_bottom: "DblBot",
  pat_hh_hl: "UpTrend",
  pat_ll_lh: "DnTrend",
  pat_head_shoulders: "H&S",
  pat_inv_head_shoulders: "iH&S",
  pat_breakout_up: "BkOut↑",
  pat_breakout_down: "BkDn↓",
  pat_ascending_triangle: "Asc△",
  pat_descending_triangle: "Desc△",
  pat_symmetrical_triangle: "Sym△",
};

const PATTERN_GROUP: Record<string, keyof PatternFilters> = {
  pat_doji: "candlestick",
  pat_hammer: "candlestick",
  pat_shooting_star: "candlestick",
  pat_marubozu_bull: "candlestick",
  pat_marubozu_bear: "candlestick",
  pat_engulfing_bull: "candlestick",
  pat_engulfing_bear: "candlestick",
  pat_double_top: "structural",
  pat_double_bottom: "structural",
  pat_hh_hl: "structural",
  pat_ll_lh: "structural",
  pat_head_shoulders: "structural",
  pat_inv_head_shoulders: "structural",
  pat_ascending_triangle: "triangle",
  pat_descending_triangle: "triangle",
  pat_symmetrical_triangle: "triangle",
  pat_breakout_up: "breakout",
  pat_breakout_down: "breakout",
};

export default function PriceChart({ candles, markers = [], patternFilters, showSR, resistanceLevels, supportLevels, onOpenSettings }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    if (!containerRef.current || !candles.length) return;

    chartRef.current?.remove();
    chartRef.current = null;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#1a1a2e" },
        textColor: "#d1d4dc",
      },
      grid: {
        vertLines: { color: "#2a2a3e" },
        horzLines: { color: "#2a2a3e" },
      },
      width: containerRef.current.clientWidth,
      height: 500,
      crosshair: { mode: 0 },
      timeScale: {
        timeVisible: false,
        borderColor: "#2a2a3e",
      },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: "#26a69a",
      downColor: "#ef5350",
      borderUpColor: "#26a69a",
      borderDownColor: "#ef5350",
      wickUpColor: "#26a69a",
      wickDownColor: "#ef5350",
    });

    candleSeries.setData(
      candles.map((c) => ({
        time: c.ts,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );

    // Pattern markers filtered by group
    const filtered = markers.filter((m) => {
      const group = PATTERN_GROUP[m.pattern];
      return group ? patternFilters[group] : false;
    });
    if (filtered.length) {
      candleSeries.setMarkers(
        filtered.map((m) => {
          const style = MARKER_STYLES[m.direction] ?? MARKER_STYLES.neutral;
          return {
            time: m.ts,
            position: style.position,
            shape: style.shape,
            color: style.color,
            text: PATTERN_SHORT[m.pattern] ?? m.pattern,
          };
        })
      );
    }

    // S/R lines
    const priceLines: { id: string; remove: () => void }[] = [];
    if (showSR) {
      for (const r of resistanceLevels) {
        priceLines.push(candleSeries.createPriceLine({
          price: r, color: "#ef5350", lineWidth: 1, lineStyle: 2,
          axisLabelVisible: true, title: "R",
        }));
      }
      for (const s of supportLevels) {
        priceLines.push(candleSeries.createPriceLine({
          price: s, color: "#26a69a", lineWidth: 1, lineStyle: 2,
          axisLabelVisible: true, title: "S",
        }));
      }
    }

    const volumeSeries = chart.addHistogramSeries({
      priceFormat: { type: "volume" },
      priceScaleId: "volume",
    });

    chart.priceScale("volume").applyOptions({
      scaleMargins: { top: 0.85, bottom: 0 },
    });

    volumeSeries.setData(
      candles.map((c) => ({
        time: c.ts,
        value: c.volume,
        color: c.close >= c.open ? "rgba(38,166,154,0.4)" : "rgba(239,83,80,0.4)",
      }))
    );

    chart.timeScale().fitContent();
    chartRef.current = chart;

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, markers, patternFilters, showSR, resistanceLevels, supportLevels]);

  return (
    <Box sx={{ position: "relative" }}>
      <div
        ref={containerRef}
        style={{ width: "100%", borderRadius: 8, overflow: "hidden" }}
      />
      <IconButton
        onClick={onOpenSettings}
        size="small"
        sx={{
          position: "absolute",
          top: 8,
          right: 8,
          bgcolor: "rgba(0,0,0,0.6)",
          color: "#d1d4dc",
          "&:hover": { bgcolor: "rgba(0,0,0,0.8)" },
          zIndex: 10,
        }}
      >
        <SettingsIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}
