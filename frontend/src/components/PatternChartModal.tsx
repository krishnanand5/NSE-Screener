import { useEffect, useRef } from "react";
import { Dialog, DialogTitle, DialogContent, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { createChart, ColorType } from "lightweight-charts";
import type { Candle, PatternRow, PatternMarker } from "../types";

interface Props {
  row: PatternRow;
  candles: Candle[];
  markers: PatternMarker[];
  onClose: () => void;
}

export default function PatternChartModal({ row, candles, markers, onClose }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !candles.length) return;

    const centerIdx = candles.findIndex((c) => c.ts === row.ts);
    if (centerIdx < 0) return;

    const halfWindow = 15;
    const start = Math.max(0, centerIdx - halfWindow);
    const end = Math.min(candles.length, centerIdx + halfWindow + 1);
    const slice = candles.slice(start, end);
    const sliceTs = new Set(slice.map((c) => c.ts));

    const container = containerRef.current;
    const width = Math.max(container.clientWidth || 600, 400);

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: "#1a1a2e" },
        textColor: "#d1d4dc",
      },
      grid: { vertLines: { color: "#2a2a3e" }, horzLines: { color: "#2a2a3e" } },
      width,
      height: 350,
      crosshair: { mode: 0 },
      timeScale: { timeVisible: false, borderColor: "#2a2a3e" },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: "#26a69a", downColor: "#ef5350",
      borderUpColor: "#26a69a", borderDownColor: "#ef5350",
      wickUpColor: "#26a69a", wickDownColor: "#ef5350",
    });

    candleSeries.setData(
      slice.map((c) => ({
        time: c.ts, open: c.open, high: c.high, low: c.low, close: c.close,
      }))
    );

    const windowMarkers = markers
      .filter((m) => sliceTs.has(m.ts))
      .map((m) => {
        const style: Record<string, { position: "aboveBar" | "belowBar" | "inBar"; shape: "arrowUp" | "arrowDown" | "circle"; color: string }> = {
          bullish: { position: "belowBar", shape: "arrowUp", color: "#26a69a" },
          bearish: { position: "aboveBar", shape: "arrowDown", color: "#ef5350" },
          neutral: { position: "inBar", shape: "circle", color: "#ffd54f" },
        };
        const s = style[m.direction] ?? style.neutral;
        return { time: m.ts, position: s.position, shape: s.shape, color: s.color, text: m.pattern.replace("pat_", "") };
      });

    if (windowMarkers.length) {
      candleSeries.setMarkers(windowMarkers);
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
  }, [row, candles, markers]);

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ m: 0, p: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {row.ts}
        <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent>
        <div ref={containerRef} style={{ width: "100%", borderRadius: 8, overflow: "hidden" }} />
      </DialogContent>
    </Dialog>
  );
}
