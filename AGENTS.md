# NSE-Screener — Build Plan

## Overview
A technical + fundamental stock screener for NSE & BSE equities, running as a
daily EOD scan, with results served via a React+MUI web UI.

**Tech stack**: TypeScript end-to-end (React frontend + Express backend + NSE
sidecar). Python was ported to TS in M6 — no Python remains.

## Architecture
```
Browser (React 19 + Vite :5173)
  → Express API server (`server/` :8000)
    → NSE sidecar (`nse_server/` :3001)
      → stock-nse-india npm package (scrapes NSE public APIs)
```

All three started via `npm start` (uses `concurrently`):
```bash
npm start   # sidecar (:3001) + API (:8000) + Vite (:5173)
```

## Data Source
- **stock-nse-india** (npm package v1.4+) — auth-free, scrapes NSE public APIs.
  Runs as a local Node.js sidecar process.
  - Endpoints: historical daily OHLCV, intraday (5-min), symbols, equity details,
    corporate info.
  - No auth, no token refresh.
- **Upstox API** — previously used but token expires daily. Auto-refresh not
  implemented. Workaround: stock-nse-india sidecar for free data.

### Fundamentals (TBD)
  - stock-nse-india provides corporate info but not full fundamentals.
  - Options: Screener.in scraping vs TrueData/Trendlyne/Tijori (all open).

## Indicator Library
- **`technicalindicators`** (npm package v3.1+) — all TA indicators.
- **SuperTrend** manually implemented (not exported by v3).
- Pure math candlestick + structural patterns (no library dependency).

## Indicators Computed (per stock, EOD)
### Technical (`server/src/indicators/technical.ts`)
- Trend: SMA/EMA 20/50/100/200, ADX(14), SuperTrend.
- Momentum: RSI(14), MACD(12,26,9), Stochastic(14,3,3), Williams %R(14), ROC.
- Volatility: Bollinger Bands(20,2), ATR(14), Keltner Channels.
- Volume: OBV, volume vs 20-day avg.
- 52-week high/low (rolling 252-bar window).

### Candlestick (`server/src/indicators/candlestick.ts`)
7 patterns: doji, hammer, shooting star, marubozu (bull/bear), engulfing (bull/bear).

### Structural (`server/src/indicators/structure.ts`)
11 patterns: swing-point detection, double top/bottom, HH/HL, LL/LH,
head & shoulders (regular + inverse), ascending/descending/symmetrical triangles,
`next_swing_pct`, `pat_breakout_up` / `pat_breakout_down` aggregation (5-bar rolling).

## Screening Engine (`server/src/engine/rules.ts`)
- **Rule format**: YAML DSL evaluated against the latest indicator row.
  Supports `col > val`, `col.between(a, b)`, `col == val`, etc.
- **7 strategies** in `config/strategies/*.yaml`:
  1. Momentum
  2. Value
  3. Quality
  4. Breakout (legacy)
  5. Breakout Long
  6. Breakdown Short
  7. Mean Reversion

## Web UI
- **Frontend** (`frontend/`): React 19 + MUI 6 + lightweight-charts 4.
  - Symbol input + lookback (1/2/3/5yr) + timeframe (daily/weekly/monthly).
  - Interactive candlestick chart with toggleable pattern markers.
  - Metrics panel (RSI, MACD, ADX, ATR, BB, volume ratio, SMA200, 52w hi/lo).
  - Pattern history table (dynamic columns, swing %, projected target, S/R chips).
  - Zoomed chart modal per row (eye icon).
  - Strategy results table (pass/fail per strategy with failed rules).
- **Backend** (`server/`): Express 5 + TypeScript.
  - `GET /api/analyze?symbol=TCS&years=2&timeframe=daily` — full analysis.
  - `GET /api/health` — server + sidecar status.
  - Timeframe resampling (daily → weekly/monthly) done server-side.
  - S/R from nearest swing points. Projected targets via close ± ATR×multiplier.

## Project Structure
```
NSE-Screener/
├── package.json           (root — `npm start` runs all 3 services)
├── AGENTS.md
├── .env.example
├── .gitignore
├── nse_server/            (NSE data sidecar, TypeScript → port 3001)
│   ├── package.json
│   ├── tsconfig.json
│   └── server.ts
├── server/                (Express API backend → port 8000)
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                 (Express app, routes)
│       ├── types.ts                 (TS interfaces)
│       ├── data/
│       │   └── nse_client.ts        (NSE sidecar HTTP client)
│       ├── indicators/
│       │   ├── technical.ts         (technicalindicators + SuperTrend)
│       │   ├── candlestick.ts       (7 candlestick patterns)
│       │   └── structure.ts         (swing + structural patterns)
│       └── engine/
│           └── rules.ts             (YAML DSL evaluator)
├── frontend/              (React + Vite app → port 5173)
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── api.ts
│       ├── types.ts
│       ├── App.tsx
│       └── components/
│           ├── SymbolInput.tsx
│           ├── PriceChart.tsx
│           ├── MetricsPanel.tsx
│           ├── PatternSection.tsx
│           ├── PatternChartModal.tsx
│           └── StrategyResults.tsx
├── config/
│   ├── strategies/        (7 YAML strategy files)
│   └── universe.yaml
├── data/
│   └── prices/            (cached OHLCV)
└── .github/
    └── copilot-instructions.md
```

## Running the Stack
```bash
# Terminal (or `npm start` in background):
npm start
# Starts concurrently:
#   [sidecar] nse_server/     npx tsx server.ts        :3001
#   [api]     server/         npx tsx src/index.ts      :8000
#   [ui]      frontend/       npm run dev               :5173
```

Individual services:
```bash
cd nse_server && npx tsx server.ts        # NSE sidecar
cd server   && npx tsx src/index.ts       # API backend
cd frontend && npm run dev                # React dev server
```

## Milestones
1. **M1 — Skeleton & Data** ✅ Repo structure, NSE sidecar, data fetching.
2. **M2 — Indicators** ✅ pandas-ta → ported to `technicalindicators` in TS.
3. **M3 — Engine** ✅ YAML DSL evaluator, 7 strategies.
4. **M4 — Alerts** (blocked — no Telegram/email creds configured yet)
   - Stubs exist in old Python code (deleted). Need to re-implement in TS.
   - Need `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `EMAIL_SMTP_PASS`.
5. **M5 — Hardening** (not started) Retry, backoff, cron, observability.
6. **M6 — Python → TypeScript port** ✅ Complete. All Python code deleted.
   - `technicalindicators` v3 replaces pandas-ta.
   - SuperTrend manually implemented.
   - Candlestick + structural patterns ported as pure TS math.
   - Express 5 replaces FastAPI.
   - Started via `npm start` (concurrently).

## Open Items (need user input)
1. **Upstox token refresh** — not implemented. Workaround: stock-nse-india.
2. **Fundamentals provider** — Screener.in / TrueData / Trendlyne / Tijori.
3. **Alert destination** — Telegram bot token + chat ID, Gmail app password.
4. **Backtest scope** — confirmed for v1, not yet built.
5. **Universe size cap** — full ~5500 stocks vs Nifty 500 cap.
6. **TS tests** — Python test files deleted. Need to port golden-vector tests.
7. **Alerts re-implementation** — old Python alert stubs deleted; needs TS rewrite.

## Compliance / Guardrails
- Respect Upstox ToS: no redistribution of raw data outside personal use.
- Cache locally only; no public hosting of screener results.
- No auto-trading / order placement in v1.
- API keys never committed; `.env` is gitignored.
