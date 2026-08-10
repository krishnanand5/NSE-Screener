# Help Section — Design Spec

**Date**: 2025-08-09
**Status**: Approved — ready for implementation
**Scope**: A help dialog with tabs explaining all indicators and terms used in the app.

---

## Overview

Add a Help section to NSE-Screener that explains every technical indicator, pattern,
and term the app surfaces to the user. Access via a `?` help icon in the AppBar,
opening a full-screen MUI Dialog with top-level tabs per category. Content uses MUI
Tables and Accordions to arrange categories and their constituents.

Decisions:
- **Access**: Help icon in AppBar (next to bookmark + settings) → full-screen Dialog.
- **Content depth**: Moderate — name, formula/parameters, and one-line interpretation
  per item. No deep educational prose.
- **Layout**: MUI Tabs for top-level categories; each tab is a section with MUI Tables
  for tabular data; standalone terms use short definition blocks.

---

## Files Changed / Created

| Action   | File | Purpose |
|----------|------|---------|
| **New**  | `frontend/src/components/HelpDialog.tsx` | Dialog shell + MUI Tabs + renders active tab |
| **New**  | `frontend/src/components/help/IndicatorsHelp.tsx` | Trend / Momentum / Volatility / Volume / Price Level indicator tables |
| **New**  | `frontend/src/components/help/PatternsHelp.tsx` | Candlestick (7) + Structural (11) pattern tables |
| **New**  | `frontend/src/components/help/InsightsHelp.tsx` | Valuation / Quality / Momentum / Volume check tables |
| **New**  | `frontend/src/components/help/ConfidenceHelp.tsx` | Confidence score components, zones, outcomes, S/R, glossary |
| Modified | `frontend/src/App.tsx` | Add help icon to AppBar + `<HelpDialog open.../>` state |

**Total: 5 new files, 1 modified.** No backend changes, no new deps.

---

## Component: `HelpDialog.tsx`

MUI `Dialog` (fullWidth, maxWidth="lg"), `DialogTitle` "Help", scrollable `DialogContent`.

Top-level MUI `Tabs` (vertical `variant="scrollable"` on the left, or horizontal
`centered` — whichever renders cleanest in a full-width dialog). Tabs:

1. **Indicators** → `<IndicatorsHelp />`
2. **Patterns** → `<PatternsHelp />`
3. **Insights** → `<InsightsHelp />`
4. **Confidence & Terms** → `<ConfidenceHelp />`

Props:
```typescript
interface Props {
  open: boolean;
  onClose: () => void;
}
```

Each tab renders its content beneath the tab bar; the dialog body scrolls
(`DialogContent` with `dividers`). A Close/Cancel button in `DialogActions`.

---

## Component: `IndicatorsHelp.tsx`

Sections (each a `<Typography variant="h6">` header + `TableContainer` + `Table`):

- **Trend** — SMA(20/50/100/200), EMA(20/50/100/200), ADX(14), SuperTrend(7, 3)
- **Momentum** — RSI(14), MACD(12,26,9), Signal, Histogram, Stochastic(14,3,3),
  Williams %R(14), ROC(10)
- **Volatility** — Bollinger Bands(20,2), ATR(14), Keltner Channels
- **Volume** — OBV, Volume ratio (vol/20d avg)
- **Price Level** — 52-week high/low (252-bar), LTP

Per-row columns: **Indicator** | **Parameters** | **What it tells you**

Example interpretation rows:
- RSI(14) — "Momentum 0–100. >70 overbought, <30 oversold, 50–70 bullish zone."
- ADX(14) — "Trend strength. >25 strong, 20–25 moderate, <20 weak/choppy."
- MACD — "Signal crossovers hint at momentum shifts; histogram = MACD − signal."
- ATR(14) — "Average true range; how much price typically moves per bar."
- SuperTrend(7,3) — "Trend-following line; price above = uptrend, below = downtrend."
- Vol ratio — "Today's volume vs 20-day average; >2 = heavy, 1–2 = normal, <1 = thin."
- 52W high/low — "Highest high / lowest low over the last 252 bars."

---

## Component: `PatternsHelp.tsx`

Two sections:

### Candlestick Patterns (7)
Table columns **Pattern** | **Direction** | **Signals**

- Doji — neutral — indecision, body tiny vs range
- Hammer — bullish — long lower wick, short upper wick after a decline
- Shooting Star — bearish — long upper wick, short lower wick after a rise
- Marubozu Bull/Bear — bullish/bearish — full-bodied candle, no wicks
- Engulfing Bull/Bear — bullish/bearish — current body engulfs prior body

### Structural Patterns (11)
Table columns **Pattern** | **Direction** | **Signals**

- Double Top / Double Bottom — bearish/bullish — failure at prior high/low, neckline break
- HH/HL (UpTrend), LL/LH (DnTrend) — bull/bear — rising/falling swing sequence
- Head & Shoulders / Inverse H&S — bear/bull — neckline break
- Asc / Desc / Symmetrical Triangle — bull/bear/neutral — consolidation breakout
- Breakout up/down — bull/bear — any bullish/bearish pattern in last 5 bars

Plus a note row under the tables: patterns are computed on daily/weekly/monthly bars
with an 11-bar swing window.

---

## Component: `InsightsHelp.tsx`

Explains the "Why this stock" card. Four group sections, each a small intro sentence
+ a table of its checks.

Table columns: **Metric** | **Healthy threshold** | **Meaning**

- **Valuation** — P/E (<25: cheap), P/B (<3: cheap)
- **Quality** — ROE (>15%: strong), ROCE (>20%: efficient), Net profit TTM (>0: profitable)
- **Momentum** — RSI 50–70 (healthy), MACD hist >0, Close vs SMA200 (above = bullish)
- **Volume** — Volume ratio >2 (heavy)

Note block: fundamentals come from Upstox; missing values show "no data".

---

## Component: `ConfidenceHelp.tsx`

Mixed content — short definition tables + formula descriptions + glossary.

Sections:
1. **Confidence Score** — what it is (−100 to +100, bullish >15, neutral −15..15,
   bearish <−15) + a table of its 6 weighted components (ADX×Trend 30%, RSI 20%,
   MACD hist 15%, Volume 15%, SuperTrend 10%, BB position 10%). Note weights
   renormalize when data is missing.
2. **RSI / ADX / Volume zones** — small table of the zone/label thresholds used in
   the confidence modal.
3. **Pattern outcomes** — table: Hit / Reversed / Expired / Pending with what each
   means (target reached, stop breached, window exhausted 10 bars, undecided).
4. **Other terms (glossary)** — definition list (MUI `List` or table):
   Support / Resistance, Projected Target, Fwd %, Swing %, 52-week range.

---

## App.tsx Changes

1. Add `const [helpOpen, setHelpOpen] = useState(false);`
2. Add `?` icon button in AppBar after the bookmark button, before Settings:
   `<IconButton color="inherit" onClick={() => setHelpOpen(true)}><HelpOutlineIcon /></IconButton>`
3. Render `<HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />` after
   the watchlist panel / settings dialog.

Imports: `HelpOutlineIcon` from `@mui/icons-material/HelpOutline`, `HelpDialog`.

---

## Edge Cases / Notes

- Dialog is scrollable; long content never overflows the viewport.
- Tabs keep all four categories reachable without closing the dialog.
- No backend/API/data changes; all content is static JSX.
- Follows existing conventions: dark theme via MUI, no code comments unless
  non-obvious, camelCase naming.

## What Does NOT Change

- Server, types, api.ts, all existing components except App.tsx.
- No new npm dependencies.

## Implementation Order

1. `frontend/src/components/HelpDialog.tsx` (shell + tabs)
2. `frontend/src/components/help/IndicatorsHelp.tsx`
3. `frontend/src/components/help/PatternsHelp.tsx`
4. `frontend/src/components/help/InsightsHelp.tsx`
5. `frontend/src/components/help/ConfidenceHelp.tsx`
6. Wire into App.tsx (help icon + dialog)
7. Build + smoke test
