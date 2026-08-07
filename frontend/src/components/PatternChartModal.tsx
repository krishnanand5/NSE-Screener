import { useEffect, useRef, useState } from "react";
import { Dialog, DialogTitle, DialogContent, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { createChart, ColorType } from "lightweight-charts";
import type { Candle, PatternRow } from "../types";
import { COLORS } from "../constants";

interface Props {
  row: PatternRow;
  candles: Candle[];
  nearestResistance: number | null;
  nearestSupport: number | null;
  onClose: () => void;
}

const PATTERN_DIRECTION: Record<string, string> = {
  pat_doji: "neutral", pat_hammer: "bullish", pat_shooting_star: "bearish",
  pat_marubozu_bull: "bullish", pat_marubozu_bear: "bearish",
  pat_engulfing_bull: "bullish", pat_engulfing_bear: "bearish",
  pat_double_top: "bearish", pat_double_bottom: "bullish",
  pat_hh_hl: "bullish", pat_ll_lh: "bearish",
  pat_head_shoulders: "bearish", pat_inv_head_shoulders: "bullish",
  pat_breakout_up: "bullish", pat_breakout_down: "bearish",
  pat_ascending_triangle: "bullish", pat_descending_triangle: "bearish",
  pat_symmetrical_triangle: "neutral",
};

function findSwingIndices(candles: Candle[]): { peaks: number[]; troughs: number[] } {
  const n = candles.length;
  const peaks: number[] = [];
  const troughs: number[] = [];
  for (let i = 1; i < n - 1; i++) {
    if (candles[i].high > candles[i - 1].high && candles[i].high > candles[i + 1].high) peaks.push(i);
    if (candles[i].low < candles[i - 1].low && candles[i].low < candles[i + 1].low) troughs.push(i);
  }
  return { peaks, troughs };
}

export default function PatternChartModal({ row, candles, nearestResistance, nearestSupport, onClose }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!ready || !containerRef.current || !candles.length) return;

    const centerIdx = candles.findIndex((c) => c.ts === row.ts);
    if (centerIdx < 0) return;

    const halfWindow = 15;
    const start = Math.max(0, centerIdx - halfWindow);
    const end = Math.min(candles.length, centerIdx + halfWindow + 1);
    const slice = candles.slice(start, end);

    const container = containerRef.current;
    const width = Math.max(container.clientWidth || 600, 400);

    const chart = createChart(container, {
      layout: { background: { type: ColorType.Solid, color: "#1a1a2e" }, textColor: "#d1d4dc" },
      grid: { vertLines: { color: "#2a2a3e" }, horzLines: { color: "#2a2a3e" } },
      width, height: 350, crosshair: { mode: 0 },
      timeScale: { timeVisible: false, borderColor: "#2a2a3e" },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: COLORS.bullish, downColor: COLORS.bearish,
      borderUpColor: COLORS.bullish, borderDownColor: COLORS.bearish,
      wickUpColor: COLORS.bullish, wickDownColor: COLORS.bearish,
    });
    candleSeries.setData(slice.map((c) => ({ time: c.ts, open: c.open, high: c.high, low: c.low, close: c.close })));

    const firedPatterns = Object.keys(PATTERN_DIRECTION).filter((k) => (row as any)[k]);
    const mainPattern = firedPatterns[0];
    if (mainPattern) {
      const dir = PATTERN_DIRECTION[mainPattern];
      const style: Record<string, any> = {
        bullish: { position: "belowBar", shape: "arrowUp", color: "#26a69a" },
        bearish: { position: "aboveBar", shape: "arrowDown", color: "#ef5350" },
        neutral: { position: "inBar", shape: "circle", color: "#ffd54f" },
      };
      candleSeries.setMarkers([{ time: row.ts, ...(style[dir] ?? style.neutral), text: mainPattern.replace("pat_", "") }]);

      // Draw pattern-specific lines (check all active patterns, not just the first)
      const { peaks, troughs } = findSwingIndices(slice);

      const isTri = firedPatterns.some(p => p.includes("triangle"));
      const isDblTop = firedPatterns.includes("pat_double_top");
      const isDblBot = firedPatterns.includes("pat_double_bottom");
      const isHS = firedPatterns.includes("pat_head_shoulders");
      const isIHS = firedPatterns.includes("pat_inv_head_shoulders");
      const isHHHL = firedPatterns.includes("pat_hh_hl");
      const isLLLH = firedPatterns.includes("pat_ll_lh");
      const isBkUp = firedPatterns.includes("pat_breakout_up");
      const isBkDn = firedPatterns.includes("pat_breakout_down");

      if (isTri && peaks.length >= 2 && troughs.length >= 2) {
        const lastPeaks = peaks.slice(-4);
        const lastTroughs = troughs.slice(-4);
        const peakLine = chart.addLineSeries({ color: "#ef5350", lineWidth: 2 });
        peakLine.setData(lastPeaks.map((i) => ({ time: slice[i].ts, value: slice[i].high })));
        const troughLine = chart.addLineSeries({ color: "#26a69a", lineWidth: 2 });
        troughLine.setData(lastTroughs.map((i) => ({ time: slice[i].ts, value: slice[i].low })));
      }

      if (isDblTop && peaks.length >= 2) {
        const last2 = peaks.slice(-2);
        const avg = (slice[last2[0]].high + slice[last2[1]].high) / 2;
        const hl = chart.addLineSeries({ color: "#ef5350", lineWidth: 1, lineStyle: 2 });
        hl.setData([{ time: slice[0].ts, value: avg }, { time: slice[slice.length - 1].ts, value: avg }]);
      }

      if (isDblBot && troughs.length >= 2) {
        const last2 = troughs.slice(-2);
        const avg = (slice[last2[0]].low + slice[last2[1]].low) / 2;
        const hl = chart.addLineSeries({ color: "#26a69a", lineWidth: 1, lineStyle: 2 });
        hl.setData([{ time: slice[0].ts, value: avg }, { time: slice[slice.length - 1].ts, value: avg }]);
      }

      if (isHS && peaks.length >= 3) {
        const last3 = peaks.slice(-3);
        const neckline = (slice[last3[0]].high + slice[last3[2]].high) / 2;
        const hl = chart.addLineSeries({ color: "#ef5350", lineWidth: 1, lineStyle: 2 });
        hl.setData([{ time: slice[0].ts, value: neckline }, { time: slice[slice.length - 1].ts, value: neckline }]);
      }

      if (isIHS && troughs.length >= 3) {
        const last3 = troughs.slice(-3);
        const neckline = (slice[last3[0]].low + slice[last3[2]].low) / 2;
        const hl = chart.addLineSeries({ color: "#26a69a", lineWidth: 1, lineStyle: 2 });
        hl.setData([{ time: slice[0].ts, value: neckline }, { time: slice[slice.length - 1].ts, value: neckline }]);
      }

      if (isHHHL && troughs.length >= 2) {
        const last2 = troughs.slice(-2);
        const tl = chart.addLineSeries({ color: "#26a69a", lineWidth: 2 });
        tl.setData(last2.map((i) => ({ time: slice[i].ts, value: slice[i].low })));
      }

      if (isLLLH && peaks.length >= 2) {
        const last2 = peaks.slice(-2);
        const tl = chart.addLineSeries({ color: "#ef5350", lineWidth: 2 });
        tl.setData(last2.map((i) => ({ time: slice[i].ts, value: slice[i].high })));
      }

      if (isBkUp && troughs.length >= 1) {
        const lastT = troughs[troughs.length - 1];
        const hl = chart.addLineSeries({ color: "#26a69a", lineWidth: 1, lineStyle: 2 });
        hl.setData([{ time: slice[0].ts, value: slice[lastT].low }, { time: slice[slice.length - 1].ts, value: slice[lastT].low }]);
      }

      if (isBkDn && peaks.length >= 1) {
        const lastP = peaks[peaks.length - 1];
        const hl = chart.addLineSeries({ color: "#ef5350", lineWidth: 1, lineStyle: 2 });
        hl.setData([{ time: slice[0].ts, value: slice[lastP].high }, { time: slice[slice.length - 1].ts, value: slice[lastP].high }]);
      }
    }

    // S/R lines
    if (nearestResistance != null) {
      candleSeries.createPriceLine({ price: nearestResistance, color: "#ef5350", lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: "R" });
    }
    if (nearestSupport != null) {
      candleSeries.createPriceLine({ price: nearestSupport, color: "#26a69a", lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: "S" });
    }

    chart.timeScale().fitContent();

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        chart.applyOptions({ width: entry.contentRect.width });
        chart.timeScale().fitContent();
      }
    });
    observer.observe(container);

    return () => { observer.disconnect(); chart.remove(); };
  }, [ready, row, candles, nearestResistance, nearestSupport]);

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ m: 0, p: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {row.ts}
        <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 1 }}>
        <div ref={containerRef} style={{ width: "100%", height: 350, borderRadius: 8 }} />
      </DialogContent>
    </Dialog>
  );
}
