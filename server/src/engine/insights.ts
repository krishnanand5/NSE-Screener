import { Fundamentals, Insight, InsightGroup, GroupSummary } from "../types.js";

type Row = Record<string, any>;

interface CheckDef {
  key: string;
  label: string;
  group: InsightGroup;
  threshold: string;
  read: (row: Row) => number | null;
  test: (v: number, row: Row) => boolean;
  phrase: (v: number, row: Row, pass: boolean) => string;
}

const fmt = (n: number): string => String(Number(n.toFixed(2)));

function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

const CHECKS: CheckDef[] = [
  {
    key: "pe_ttm", label: "P/E", group: "valuation", threshold: "< 25",
    read: (r) => num(r.pe_ttm),
    test: (v) => v < 25,
    phrase: (v, _r, pass) => pass ? `cheap on P/E (${fmt(v)})` : `pricey on P/E (${fmt(v)})`,
  },
  {
    key: "pb", label: "P/B", group: "valuation", threshold: "< 3",
    read: (r) => num(r.pb),
    test: (v) => v < 3,
    phrase: (v, _r, pass) => pass ? `cheap on P/B (${fmt(v)})` : `pricey on P/B (${fmt(v)})`,
  },
  {
    key: "roe", label: "ROE", group: "quality", threshold: "> 15",
    read: (r) => num(r.roe),
    test: (v) => v > 15,
    phrase: (v, _r, pass) => pass ? `strong ROE (${fmt(v)}%)` : `weak ROE (${fmt(v)}%)`,
  },
  {
    key: "roce", label: "ROCE", group: "quality", threshold: "> 20",
    read: (r) => num(r.roce),
    test: (v) => v > 20,
    phrase: (v, _r, pass) => pass ? `efficient capital use (ROCE ${fmt(v)}%)` : `low ROCE (${fmt(v)}%)`,
  },
  {
    key: "ttm_pat", label: "Net profit", group: "quality", threshold: "> 0",
    read: (r) => num(r.ttm_pat),
    test: (v) => v > 0,
    phrase: (_v, _r, pass) => pass ? "profitable" : "not profitable",
  },
  {
    key: "rsi_14", label: "RSI(14)", group: "momentum", threshold: "50\u201370",
    read: (r) => num(r.rsi_14),
    test: (v) => v >= 50 && v <= 70,
    phrase: (v, _r, pass) => pass ? `healthy RSI (${fmt(v)})` : v < 50 ? `weak RSI (${fmt(v)})` : `overbought RSI (${fmt(v)})`,
  },
  {
    key: "macd_hist", label: "MACD hist", group: "momentum", threshold: "> 0",
    read: (r) => num(r.macd_hist),
    test: (v) => v > 0,
    phrase: (_v, _r, pass) => pass ? "MACD positive" : "MACD negative",
  },
  {
    key: "close", label: "vs SMA200", group: "momentum", threshold: "> SMA200",
    read: (r) => num(r.close),
    test: (v, r) => {
      const sma = num(r.sma_200);
      return sma !== null && v > sma;
    },
    phrase: (v, r, pass) => `trading ${pass ? "above" : "below"} ${fmt(num(r.sma_200) ?? v)} SMA200`,
  },
  {
    key: "vol_ratio_20", label: "Volume vs 20d", group: "volume", threshold: "> 2",
    read: (r) => num(r.vol_ratio_20),
    test: (v) => v > 2,
    phrase: (v, _r, pass) => pass ? `heavy volume (${fmt(v)}\u00d7)` : `quiet volume (${fmt(v)}\u00d7)`,
  },
];

const GROUPS: { group: InsightGroup; label: string }[] = [
  { group: "valuation", label: "Valuation" },
  { group: "quality", label: "Quality" },
  { group: "momentum", label: "Momentum" },
  { group: "volume", label: "Volume" },
];

export function buildInsights(latest: Row, fund: Fundamentals | null): { insights: Insight[]; summaries: GroupSummary[] } {
  const row: Row = { ...latest };
  if (fund) Object.assign(row, fund);

  const insights: Insight[] = CHECKS.map((def) => {
    const value = def.read(row);
    const pass = value !== null && def.test(value, row);
    return {
      key: def.key,
      label: def.label,
      group: def.group,
      value,
      threshold: def.threshold,
      pass,
      phrase: value !== null ? def.phrase(value, row, pass) : "no data",
    };
  });

  const summaries: GroupSummary[] = GROUPS.map((g) => {
    const checks = insights.filter((i) => i.group === g.group);
    const passed = checks.filter((i) => i.pass).length;
    const withData = checks.filter((i) => i.value !== null);
    const takeaway =
      withData.length === 0
        ? `No data for ${g.label.toLowerCase()}.`
        : `${withData.map((i) => i.phrase).join(", ")}.`;
    return {
      group: g.group,
      label: g.label,
      passed,
      total: checks.length,
      takeaway: takeaway.charAt(0).toUpperCase() + takeaway.slice(1),
    };
  });

  return { insights, summaries };
}
