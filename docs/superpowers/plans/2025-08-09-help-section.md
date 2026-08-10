# Help Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a help dialog with tabbed reference content covering every technical indicator, pattern, insight check, and term surfaced by NSE-Screener.

**Architecture:** A `HelpDialog` shell owns the Dialog + MUI Tabs and renders one of four category sub-components per active tab. Each sub-component is static JSX: MUI section headers, Tables for tabular data, and definition blocks for standalone terms. Wired from App.tsx via a `?` icon in the AppBar.

**Tech Stack:** React 19, MUI 6 (@mui/material), TypeScript 5.6.

## Global Constraints

- No code comments in source files unless the pattern is non-obvious.
- No backend/server/types/api changes. No new npm dependencies.
- MUI only — no markdown renderer, no external libraries.
- Dark-theme app; use existing MUI components (Typography, Table, Accordion, Stack).
- camelCase TS naming, React-first imports.
- Content depth: moderate — name + parameters + one-line interpretation per item.
- All four category content components render pure static JSX with no props.
- Verification gate: `npm run build` from `frontend/` (runs `tsc -b && vite build`). No test framework in repo.

---

### Task 1: Create the category content components

**Files:**
- Create: `frontend/src/components/help/IndicatorsHelp.tsx`
- Create: `frontend/src/components/help/PatternsHelp.tsx`
- Create: `frontend/src/components/help/InsightsHelp.tsx`
- Create: `frontend/src/components/help/ConfidenceHelp.tsx`

**Interfaces:**
- Consumes: nothing (static, no props).
- Produces: four default-export components, each `() => JSX.Element`:
  - `IndicatorsHelp` — indicator reference tables
  - `PatternsHelp` — candlestick + structural pattern tables
  - `InsightsHelp` — insight-check reference tables
  - `ConfidenceHelp` — confidence score, zones, outcomes, glossary
  These exact names are imported by HelpDialog in Task 2.

- [ ] **Step 1: Create the help directory**

Run:
```bash
mkdir -p frontend/src/components/help
```
Expected: directory created.

- [ ] **Step 2: Write `IndicatorsHelp.tsx`**

Create `frontend/src/components/help/IndicatorsHelp.tsx`:

```typescript
import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from "@mui/material";

interface Row {
  indicator: string;
  parameters: string;
  meaning: string;
}

function Section({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>{title}</Typography>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow sx={{ "& th": { fontWeight: 700 } }}>
              <TableCell>Indicator</TableCell>
              <TableCell>Parameters</TableCell>
              <TableCell>What it tells you</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.indicator}>
                <TableCell sx={{ fontWeight: 500 }}>{r.indicator}</TableCell>
                <TableCell>{r.parameters}</TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{r.meaning}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

const ROWS: Record<string, Row[]> = {
  Trend: [
    { indicator: "SMA", parameters: "20 / 50 / 100 / 200 periods", meaning: "Simple Moving Average of closes. Longer SMAs describe the dominant trend; price above SMA200 = long-term uptrend." },
    { indicator: "EMA", parameters: "20 / 50 / 100 / 200 periods", meaning: "Exponential Moving Average — weights recent prices more heavily; reacts faster than SMA." },
    { indicator: "ADX", parameters: "14 periods", meaning: "Trend strength, not direction. >25 strong trend, 20–25 moderate, <20 weak/choppy." },
    { indicator: "SuperTrend", parameters: "Period 7, multiplier 3", meaning: "Trend-following line derived from ATR. Price above = uptrend, below = downtrend." },
  ],
  Momentum: [
    { indicator: "RSI", parameters: "14 periods", meaning: "Momentum, 0–100. >70 overbought, <30 oversold, 50–70 healthy bullish zone." },
    { indicator: "MACD", parameters: "12 / 26 / 9", meaning: "EMA pressure gauge. Signal-line crossovers hint at momentum shifts; histogram = MACD − signal." },
    { indicator: "MACD Signal", parameters: "9-period EMA", meaning: "Slow average of MACD; crossing above/below the MACD line marks momentum turns." },
    { indicator: "MACD Histogram", parameters: "MACD − signal", meaning: "Positive = bullish momentum building; negative = bearish." },
    { indicator: "Stochastic", parameters: "14, 3, 3", meaning: "Close vs recent high/low range. >80 overbought, <20 oversold." },
    { indicator: "Williams %R", parameters: "14 periods", meaning: "Range position of close. −20 to 0 overbought, −80 to −100 oversold." },
    { indicator: "ROC", parameters: "10 periods", meaning: "Rate of change of close over 10 bars — raw momentum reading." },
  ],
  Volatility: [
    { indicator: "Bollinger Bands", parameters: "20 periods, 2 std dev", meaning: "Channel around 20-SMA. Narrow = low volatility, wide = high; touch of upper/lower band signals strength/stretch." },
    { indicator: "ATR", parameters: "14 periods", meaning: "Average True Range — typical price move per bar. Used for stops and projected targets." },
    { indicator: "Keltner Channels", parameters: "20-period EMA, 20 ATR, ×2", meaning: "Volatility channel around an EMA; price beyond the bands signals trend strength." },
  ],
  Volume: [
    { indicator: "OBV", parameters: "Cumulative volume", meaning: "On-Balance Volume — adds volume on up days, subtracts on down days; slope confirms price trend." },
    { indicator: "Volume ratio", parameters: "Today vs 20-day avg", meaning: ">2 = heavy volume, 1–2 = normal, <1 = thin." },
  ],
  "Price Level": [
    { indicator: "52-week high / low", parameters: "Rolling 252 bars", meaning: "Highest high and lowest low over the last year of bars; context for range position." },
    { indicator: "LTP / Change %", parameters: "Latest close", meaning: "Last traded price and its percent move vs the prior close." },
  ],
};

export default function IndicatorsHelp() {
  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        All indicators are computed server-side on the daily bars (resampled for weekly/monthly timeframes).
      </Typography>
      {Object.entries(ROWS).map(([title, rows]) => (
        <Section key={title} title={title} rows={rows} />
      ))}
    </Box>
  );
}
```

- [ ] **Step 3: Write `PatternsHelp.tsx`**

Create `frontend/src/components/help/PatternsHelp.tsx`:

```typescript
import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from "@mui/material";

interface Row {
  pattern: string;
  direction: string;
  signals: string;
}

function PatternTable({ rows }: { rows: Row[] }) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow sx={{ "& th": { fontWeight: 700 } }}>
            <TableCell>Pattern</TableCell>
            <TableCell>Direction</TableCell>
            <TableCell>Signals</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.pattern}>
              <TableCell sx={{ fontWeight: 500 }}>{r.pattern}</TableCell>
              <TableCell>{r.direction}</TableCell>
              <TableCell sx={{ color: "text.secondary" }}>{r.signals}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

const CANDLESTICKS: Row[] = [
  { pattern: "Doji", direction: "Neutral", signals: "Body nearly zero vs the range — open and close almost equal; indecision." },
  { pattern: "Hammer", direction: "Bullish", signals: "Long lower wick, small body near the top, after a decline — sellers pushed down but buyers reclaimed." },
  { pattern: "Shooting Star", direction: "Bearish", signals: "Long upper wick, small body near the bottom, after a rise — buyers pushed up but sellers reclaimed." },
  { pattern: "Marubozu Bull", direction: "Bullish", signals: "Full-bodied bullish candle with almost no wicks — buyers dominated the whole bar." },
  { pattern: "Marubozu Bear", direction: "Bearish", signals: "Full-bodied bearish candle with almost no wicks — sellers dominated the whole bar." },
  { pattern: "Engulfing Bull", direction: "Bullish", signals: "Bullish body engulfs the prior bearish body — sentiment flip higher." },
  { pattern: "Engulfing Bear", direction: "Bearish", signals: "Bearish body engulfs the prior bullish body — sentiment flip lower." },
];

const STRUCTURAL: Row[] = [
  { pattern: "Double Top", direction: "Bearish", signals: "Two swing highs near the same level; a close below the valley between them breaks it." },
  { pattern: "Double Bottom", direction: "Bullish", signals: "Two swing lows near the same level; a close above the peak between them confirms it." },
  { pattern: "HH/HL (UpTrend)", direction: "Bullish", signals: "Rising sequence of swing highs and lows — higher highs, higher lows." },
  { pattern: "LL/LH (DnTrend)", direction: "Bearish", signals: "Falling sequence of swing highs and lows — lower highs, lower lows." },
  { pattern: "Head & Shoulders", direction: "Bearish", signals: "Three highs: middle (head) above two similar shoulders; a close below the neckline confirms." },
  { pattern: "Inverse H&S", direction: "Bullish", signals: "Mirror image with three lows; a close above the neckline confirms." },
  { pattern: "Ascending Triangle", direction: "Bullish", signals: "Flat resistance, rising support — squeeze resolving upward." },
  { pattern: "Descending Triangle", direction: "Bearish", signals: "Flat support, falling resistance — squeeze resolving downward." },
  { pattern: "Symmetrical Triangle", direction: "Neutral", signals: "Falling peaks, rising troughs — consolidation; breaks either way." },
  { pattern: "Breakout (up / down)", direction: "Bullish / Bearish", signals: "Any bullish or bearish pattern firing within the last 5 bars — aggregated confirmation." },
];

export default function PatternsHelp() {
  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 1 }}>Candlestick Patterns</Typography>
      <PatternTable rows={CANDLESTICKS} />
      <Typography variant="h6" sx={{ mt: 3, mb: 1 }}>Structural Patterns</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Structural patterns use an 11-bar swing window (order 5) to find swing highs/lows,
        then compare their geometry. Triangles are detected with local peaks/troughs.
      </Typography>
      <PatternTable rows={STRUCTURAL} />
    </Box>
  );
}
```

- [ ] **Step 4: Write `InsightsHelp.tsx`**

Create `frontend/src/components/help/InsightsHelp.tsx`:

```typescript
import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from "@mui/material";

interface Row {
  metric: string;
  threshold: string;
  meaning: string;
}

function Group({ title, blurb, rows }: { title: string; blurb: string; rows: Row[] }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="h6" sx={{ mb: 0.5 }}>{title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{blurb}</Typography>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow sx={{ "& th": { fontWeight: 700 } }}>
              <TableCell>Metric</TableCell>
              <TableCell>Healthy threshold</TableCell>
              <TableCell>Meaning</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.metric}>
                <TableCell sx={{ fontWeight: 500 }}>{r.metric}</TableCell>
                <TableCell>{r.threshold}</TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{r.meaning}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

const GROUPS = [
  {
    title: "Valuation",
    blurb: "How cheap or expensive the stock looks versus its earnings and book value.",
    rows: [
      { metric: "P/E (TTM)", threshold: "< 25", meaning: "Price-to-earnings. Below 25 considered cheap for this screener's filter." },
      { metric: "P/B", threshold: "< 3", meaning: "Price-to-book. Below 3 considered reasonably priced." },
    ],
  },
  {
    title: "Quality",
    blurb: "Profitability and how efficiently the company uses capital.",
    rows: [
      { metric: "ROE", threshold: "> 15%", meaning: "Return on equity — profit per unit of shareholder equity." },
      { metric: "ROCE", threshold: "> 20%", meaning: "Return on capital employed — profitability of all capital used." },
      { metric: "Net profit (TTM)", threshold: "> 0", meaning: "Trailing-twelve-month net profit; positive = profitable." },
    ],
  },
  {
    title: "Momentum",
    blurb: "How strong the current price trend is.",
    rows: [
      { metric: "RSI(14)", threshold: "50–70", meaning: "Healthy bullish momentum without being overbought." },
      { metric: "MACD histogram", threshold: "> 0", meaning: "Positive histogram = bullish momentum building." },
      { metric: "Close vs SMA200", threshold: "Above SMA200", meaning: "Trading above the 200-day average signals a long-term uptrend." },
    ],
  },
  {
    title: "Volume",
    blurb: "How active today's trading is versus normal.",
    rows: [
      { metric: "Volume ratio", threshold: "> 2", meaning: "Today's volume vs 20-day average; above 2 = heavy conviction volume." },
    ],
  },
];

export default function InsightsHelp() {
  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        The "Why this stock" card groups pass/fail checks into Valuation, Quality,
        Momentum, and Volume. Fundamentals (P/E, P/B, ROE, ROCE, net profit) come from
        Upstox; when they are unavailable the check shows "no data".
      </Typography>
      {GROUPS.map((g) => (
        <Group key={g.title} {...g} />
      ))}
    </Box>
  );
}
```

- [ ] **Step 5: Write `ConfidenceHelp.tsx`**

Create `frontend/src/components/help/ConfidenceHelp.tsx`:

```typescript
import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, List, ListItem, ListItemText, Divider } from "@mui/material";

interface ComponentRow {
  name: string;
  weight: string;
  meaning: string;
}

const COMPONENTS: ComponentRow[] = [
  { name: "ADX × Trend", weight: "30%", meaning: "Trend strength and direction (above/below SMA200)." },
  { name: "RSI (mapped)", weight: "20%", meaning: "How far RSI sits from neutral 50." },
  { name: "MACD histogram", weight: "15%", meaning: "Sign and size of the momentum histogram." },
  { name: "Volume ratio", weight: "15%", meaning: "Volume relative to the 20-day average." },
  { name: "SuperTrend", weight: "10%", meaning: "On which side of the SuperTrend price sits." },
  { name: "Bollinger position", weight: "10%", meaning: "Where close sits within the bands (0–100% range)." },
];

const ZONES = [
  { label: "RSI", thresholds: "≥70 overbought · 50–70 bullish · 30–50 bearish · <30 oversold" },
  { label: "ADX", thresholds: "≥50 very strong · 25–50 strong · 20–25 moderate · <20 weak/choppy" },
  { label: "Volume", thresholds: ">2× high · 1–2× normal · ≤1× thin" },
];

const OUTCOMES = [
  { outcome: "Hit", meaning: "Target or nearest S/R level was reached within 10 forward bars." },
  { outcome: "Reversed", meaning: "Stop (1× ATR) or S/R level was breached against the pattern direction." },
  { outcome: "Expired", meaning: "10 forward bars passed with neither a hit nor a reversal." },
  { outcome: "Pending", meaning: "Still within the 10-bar window; outcome not yet decided." },
];

export default function ConfidenceHelp() {
  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 0.5 }}>Confidence Score</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        A weighted score from −100 to +100. Above +15 = bullish, −15 to +15 = neutral,
        below −15 = bearish. When indicator data is missing, that component is dropped
        and the remaining weights renormalize.
      </Typography>
      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ "& th": { fontWeight: 700 } }}>
              <TableCell>Component</TableCell>
              <TableCell>Weight</TableCell>
              <TableCell>Meaning</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {COMPONENTS.map((c) => (
              <TableRow key={c.name}>
                <TableCell sx={{ fontWeight: 500 }}>{c.name}</TableCell>
                <TableCell>{c.weight}</TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{c.meaning}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" sx={{ mb: 1 }}>Zone Thresholds</Typography>
      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ "& th": { fontWeight: 700 } }}>
              <TableCell>Indicator</TableCell>
              <TableCell>Thresholds</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ZONES.map((z) => (
              <TableRow key={z.label}>
                <TableCell sx={{ fontWeight: 500 }}>{z.label}</TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{z.thresholds}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" sx={{ mb: 1 }}>Pattern Outcomes</Typography>
      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ "& th": { fontWeight: 700 } }}>
              <TableCell>Outcome</TableCell>
              <TableCell>Meaning</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {OUTCOMES.map((o) => (
              <TableRow key={o.outcome}>
                <TableCell sx={{ fontWeight: 500 }}>{o.outcome}</TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{o.meaning}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" sx={{ mb: 0.5 }}>Other Terms</Typography>
      <List dense>
        <ListItem disableGutters><ListItemText primary="Support / Resistance" secondary="Nearest swing low below close (support) and swing high above close (resistance). Rendered as dashed lines on the chart." /></ListItem>
        <Divider component="li" />
        <ListItem disableGutters><ListItemText primary="Projected Target" secondary="Close ± ATR × multiplier (1.5× candlestick, 2× structural). The implied move target for a pattern bar." /></ListItem>
        <Divider component="li" />
        <ListItem disableGutters><ListItemText primary="To Swing (Fwd%)" secondary="Percentage from current close to the next swing point; also the actual forward return to outcome resolution." /></ListItem>
        <Divider component="li" />
        <ListItem disableGutters><ListItemText primary="52-week range" secondary="Rolling 252-bar highest high and lowest low." /></ListItem>
      </List>
    </Box>
  );
}
```

- [ ] **Step 6: Commit the four content components**

Run:
```bash
git add frontend/src/components/help/
git commit -m "feat: add help content components for indicators, patterns, insights, confidence"
```

---

### Task 2: Create the `HelpDialog` shell

**Files:**
- Create: `frontend/src/components/HelpDialog.tsx`

**Interfaces:**
- Consumes: the four default-export components from Task 1:
  - `IndicatorsHelp`, `PatternsHelp`, `InsightsHelp`, `ConfidenceHelp`.
- Produces:
  ```typescript
  interface Props { open: boolean; onClose: () => void; }
  export default function HelpDialog(props: Props): JSX.Element
  ```
  Consumed by App.tsx in Task 3.

- [ ] **Step 1: Write `HelpDialog.tsx`**

Create `frontend/src/components/HelpDialog.tsx`:

```typescript
import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Tabs,
  Tab,
  Box,
} from "@mui/material";
import IndicatorsHelp from "./help/IndicatorsHelp";
import PatternsHelp from "./help/PatternsHelp";
import InsightsHelp from "./help/InsightsHelp";
import ConfidenceHelp from "./help/ConfidenceHelp";

interface Props {
  open: boolean;
  onClose: () => void;
}

const TABS = ["Indicators", "Patterns", "Insights", "Confidence & Terms"] as const;

export default function HelpDialog({ open, onClose }: Props) {
  const [tab, setTab] = useState(0);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Help</DialogTitle>
      <Tabs
        value={tab}
        onChange={(_e, v: number) => setTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ px: 2 }}
      >
        {TABS.map((t) => (
          <Tab key={t} label={t} />
        ))}
      </Tabs>
      <DialogContent dividers>
        <Box sx={{ display: tab === 0 ? "block" : "none" }}>
          <IndicatorsHelp />
        </Box>
        <Box sx={{ display: tab === 1 ? "block" : "none" }}>
          <PatternsHelp />
        </Box>
        <Box sx={{ display: tab === 2 ? "block" : "none" }}>
          <InsightsHelp />
        </Box>
        <Box sx={{ display: tab === 3 ? "block" : "none" }}>
          <ConfidenceHelp />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
```

- [ ] **Step 2: Commit**

Run:
```bash
git add frontend/src/components/HelpDialog.tsx
git commit -m "feat: add HelpDialog shell with category tabs"
```

---

### Task 3: Wire the help dialog into `App.tsx`

**Files:**
- Modify: `frontend/src/App.tsx`

**Interfaces:**
- Consumes: `import HelpDialog from "./components/HelpDialog";`
- Produces: a `?` help icon button in the AppBar (between the bookmark and settings
  buttons) that opens the dialog; `<HelpDialog open={helpOpen} onClose={...}/>` rendered
  near the other dialogs.

- [ ] **Step 1: Add the icon import**

After the `SettingsIcon` import (currently line 16), add:

```typescript
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
```

After the `SettingsDialog` import (currently ~line 24), add:

```typescript
import HelpDialog from "./components/HelpDialog";
```

- [ ] **Step 2: Add state**

After `const [appSettingsOpen, setAppSettingsOpen] = useState(false);` (line 43), add:

```typescript
const [helpOpen, setHelpOpen] = useState(false);
```

- [ ] **Step 3: Add the help icon button**

In the `<Toolbar>`, between the bookmark button (lines 116-118) and the settings button (line 119-121), add:

```tsx
<IconButton color="inherit" onClick={() => setHelpOpen(true)}>
  <HelpOutlineIcon />
</IconButton>
```

- [ ] **Step 4: Render the dialog**

After the `<SettingsDialog .../>` block (near line 202-206 in the file, before the closing `</Box>`), add:

```tsx
<HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
```

- [ ] **Step 5: Full typecheck + build**

Run:
```bash
cd frontend && npm run build
```
Expected: PASS — `tsc -b` typechecks Tasks 1-3 (including all four content components) and `vite build` bundles.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/App.tsx
git commit -m "feat: add help icon and dialog to app bar"
```

---

### Task 4: Manual smoke test (acceptance)

**Files:** none (verification only).

- [ ] **Step 1: Rebuild**

Run:
```bash
cd frontend && npm run build
```
Expected: PASS.

- [ ] **Step 2: Start the stack**

Run:
```bash
npm start
```
Expected: API on :8000, Vite on :5173.

In the browser at http://localhost:5173:

1. Click the `?` icon in the top-right AppBar. The Help dialog opens with "Help" title and 4 tabs.
2. **Indicators tab**: verify Trend, Momentum, Volatility, Volume, and Price Level sections render with 3-column tables. Scroll within the dialog.
3. **Patterns tab**: verify Candlestick (7 rows) and Structural (10 rows) tables render.
4. **Insights tab**: verify Valuation, Quality, Momentum, Volume group tables render.
5. **Confidence & Terms tab**: verify Confidence Score + components table, Zone Thresholds table, Pattern Outcomes table, and Other Terms list render.
6. Switch between all tabs repeatedly — no layout jump, dialog body scrolls independently, no console errors.
7. Click "Close" / click outside — dialog closes. Reopen works.
8. Verify no regression: analyze a stock, open watchlist drawer, open chart settings — all still work.

- [ ] **Step 3: Commit any fixes**

Fix and commit any issues found. If all pass, no commit needed.

---

## Self-Review Notes (for the planner)

- **Spec coverage:** overview + access (T3 AppBar icon + dialog), indicators (T1 IndicatorsHelp), patterns (T1 PatternsHelp), insights (T1 InsightsHelp), confidence/terms (T1 ConfidenceHelp), dialog shell + tabs (T2), wiring (T3), smoke test (T4). All spec sections mapped.
- **No placeholders:** all code blocks complete; all commands exact.
- **Type consistency:** default-export names `IndicatorsHelp`/`PatternsHelp`/`InsightsHelp`/`ConfidenceHelp` defined in T1 match T2's imports; `Props { open, onClose }` in T2 matches T3's usage; `helpOpen`/`setHelpOpen` naming consistent within T3.
