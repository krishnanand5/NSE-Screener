# NSE-Screener — Build Plan

## Overview
A technical + fundamental stock screener for NSE & BSE equities, running as a
daily EOD scan, with results served via a React+MUI web UI.

**Tech stack**: TypeScript end-to-end (React frontend + Express backend + Upstox
API). Python was ported to TS in M6 — no Python remains.

## Architecture
```
Browser (React 19 + Vite :5173)
  → Express API server (`server/` :8000)
    → upstox-js-sdk → Upstox API (Analytics Token, 1-year read-only)
```

- Frontend never calls Upstox directly; everything goes through Express.
- Express fetches raw OHLCV via `upstox-js-sdk`, computes indicators server-side, returns JSON.

Both services started via `npm start` (uses `concurrently`):
```bash
npm start   # API (:8000) + Vite (:5173)
```

## Conventions
- **No code comments** in source files unless the pattern is non-obvious.
- **Import style**: React/MUI first, then local components, then types.
- **Naming**: camelCase for TS.
- **Config**: `.env` for secrets (gitignored).

## Data Source
- **Upstox API** — official broker API via `upstox-js-sdk` (npm package v2.29+).
  - **Auth**: `UPSTOX_ANALYTICS_TOKEN` in `.env` — 1-year validity, read-only,
    generated from Upstox Developer Apps → Analytics tab. No OAuth redirect, no
    daily token refresh.
  - **Endpoints used**: Historical Candle Data V3 (daily OHLCV), Instrument
    Search (symbol → `NSE_EQ|ISIN` key resolution), Full Market Quote, Fundamentals
    (company profile, balance sheet, key ratios, corporate actions).
  - Instrument keys (e.g. `NSE_EQ|INE467B01029`) are resolved from trading symbols
    via Instrument Search and cached in memory.
  - `UserApi.getProfile()` requires a **static IP** — avoid it with the Analytics
    Token; the health check uses Instrument Search instead.
  - Rate limits (market data): 50 req/s, 500/min, 2000/30min.

### Fundamentals (partially covered via Upstox Fundamentals API)
  - Upstox provides: company profile, balance sheet, cash flow, income statement,
    share holdings, key ratios (P/E, P/B, ROE, ROCE), corporate actions, competitors.
  - Queried by ISIN (from instrument key resolution). Accessible with the Analytics
    Token (no static IP needed).
  - Feeds the "Why this stock" diagnostics (P/E, P/B, ROE, ROCE, latest net
    profit) via `getFundamentals` in `upstox_client.ts`; cached 24h per symbol.
  - Surfaced in the UI via the Insights card.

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

## Insights Engine (`server/src/engine/insights.ts`)
- Pure `buildInsights(latest, fund)` → `{ insights, summaries }` for the "Why
  this stock" card, grouped into **Valuation**, **Quality**, **Momentum**, **Volume**.
- Each check: `value` vs `threshold` + PASS/FAIL + a narrative `phrase`
  (e.g. "pricey on P/B (7.99)"). Each group gets a templated one-line takeaway
  (e.g. "Cheap on P/E (17.13), pricey on P/B (7.99).").
- Missing/null values → `pass: false`, phrase "no data"; groups with no data →
  "No data for valuation."
- The 7 legacy YAML strategies and the `rules.ts` DSL evaluator were **removed**
  (single-stock app, no universe scan).

## Web UI
- **Frontend** (`frontend/`): React 19 + MUI 6 + lightweight-charts 4.
  - Symbol input + lookback (1/2/3/5yr) + timeframe (daily/weekly/monthly).
  - Interactive candlestick chart with toggleable pattern markers.
  - Metrics panel (RSI, MACD, ADX, ATR, BB, volume ratio, SMA200, 52w hi/lo).
  - Pattern history table (dynamic columns, swing %, projected target, S/R chips).
  - Zoomed chart modal per row (eye icon).
  - Why this stock card (Valuation/Quality/Momentum/Volume checks with values,
    thresholds, and one-line takeaways).
- **Backend** (`server/`): Express 5 + TypeScript.
  - `GET /api/analyze?symbol=TCS&years=2&timeframe=daily` — full analysis.
  - `GET /api/health` — server + Upstox API status.
  - Timeframe resampling (daily → weekly/monthly) done server-side.
  - S/R from nearest swing points. Projected targets via close ± ATR×multiplier.

## Project Structure
```
NSE-Screener/
├── package.json           (root — `npm start` runs 2 services)
├── AGENTS.md
├── .env.example
├── .gitignore
├── server/                (Express API backend → port 8000)
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                 (Express app, routes)
│       ├── types.ts                 (TS interfaces)
│       ├── types/
│       │   └── upstox-js-sdk.d.ts   (SDK type declaration)
│       ├── data/
│       │   └── upstox_client.ts     (Upstox API client via upstox-js-sdk)
│       ├── indicators/
│       │   ├── technical.ts         (technicalindicators + SuperTrend)
│       │   ├── candlestick.ts       (7 candlestick patterns)
│       │   └── structure.ts         (swing + structural patterns)
│       └── engine/
│           └── insights.ts          (why-this-stock diagnostics)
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
│           ├── InsightsCard.tsx
│           └── SettingsDialog.tsx   (token → OS keychain via Tauri IPC)
├── src-tauri/             (desktop shell, build-time Rust only)
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── capabilities/
│   ├── icons/
│   ├── binaries/          (compiled sidecars, gitignored)
│   └── src/
│       ├── main.rs
│       └── lib.rs         (spawn sidecar, keychain token commands)
├── scripts/
│   └── build-sidecar.sh   (bun build --compile → 3 platform binaries)
├── config/
│   └── universe.yaml
├── data/
│   └── prices/            (cached OHLCV)
```

## Running the Stack
```bash
# Terminal (or `npm start` in background):
npm start
# Starts concurrently:
#   [api]     server/         npx tsx src/index.ts      :8000
#   [ui]      frontend/       npm run dev               :5173
```

Individual services:
```bash
cd server   && npx tsx src/index.ts       # API backend
cd frontend && npm run dev                # React dev server
```

Test the API directly:
```bash
curl "http://localhost:8000/api/health"
curl "http://localhost:8000/api/analyze?symbol=TCS&years=2&timeframe=daily"
curl "http://localhost:8000/api/analyze?symbol=TCS&years=2&timeframe=weekly"
curl "http://localhost:8000/api/analyze?symbol=TCS&years=3&timeframe=monthly"
```

## Desktop Packaging (Tauri 2 + Node sidecar)

The app can ship as a native macOS/Windows desktop app. A Tauri 2 Rust shell
spawns the Express backend as a **sidecar** (a single compiled binary) and opens
a window at `http://127.0.0.1:8765` (fixed port, `NSE_SCREENER_PORT` overrides).

- **Sidecar**: `scripts/build-sidecar.sh` runs `bun build --compile` for three
  targets (mac-arm64, mac-x64, win-x64) into `src-tauri/binaries/<triple>/`.
  Bun cross-compiles from any single machine. `bun --compile` bundles the whole
  server (express, upstox-js-sdk, technicalindicators) into one binary.
- **Env injected at sidecar spawn**: `PORT`, `NSE_SCREENER_DIST` (resource dir),
  `UPSTOX_ANALYTICS_TOKEN` (from OS keychain).
- **Token flow**: `SettingsDialog.tsx` → `invoke("set_token")` → Rust stores it
  in the OS keychain (`keyring` crate) and restarts the sidecar with the new env.
  The backend never persists the token.
- **Static UI**: Express serves the built `frontend/dist` when
  `NSE_SCREENER_DIST` is set (SPA fallback for non-`/api` GETs).
- **Health**: `/api/health` exposes `token_set` (a token is in env) alongside
  `upstox` (Instrument Search reachability — works even without a token).
- **Build** (requires Rust + Bun, build-time only): `npm run tauri:build`.
- **gitignored**: `src-tauri/target/`, `src-tauri/binaries/`, `src-tauri/gen/`.
- Notarization / code signing intentionally skipped (personal/trusted users).

## Key Behavior Rules
1. **`UPSTOX_ANALYTICS_TOKEN` must be set** in `.env` (from Upstox Developer Apps → Analytics).
2. **Daily data** uses Upstox V3 `/historical-candle/{key}/days/1/{to}/{from}` — returns
   `[ts, open, high, low, close, volume, oi]` arrays, transformed in `upstox_client.ts`.
3. **Instrument keys** (`NSE_EQ|ISIN`) are resolved from trading symbols via Instrument
   Search (`segments=EQ, exchanges=NSE`) and cached in memory.
4. **Pattern detection** runs server-side in `server/src/indicators/`.
5. **Triangle detection** uses independent `_local_peaks`/`_local_troughs` (neighbor comparison),
   not the `center=True` swing detector — that's too strict for triangle formation.
6. **Insights** evaluate the latest bar against valuation/quality/momentum/volume
   thresholds with narrative takeaways (`buildInsights` in `server/src/engine/insights.ts`).
7. **Timeframe support** — daily (default), weekly, monthly. Weekly/monthly resample daily
   data server-side via date grouping. Indicators re-computed on aggregated data.
8. **Pattern markers** on the chart are toggleable (default off). Markers follow convention:
   bullish = green arrowUp below bar, bearish = red arrowDown above bar, neutral = yellow circle.
9. **S/R computation** — nearest swing high above close (resistance) and swing low below close
   (support) computed from `swing_high`/`swing_low` columns.
10. **Projected targets** — for bars with patterns, computes `target = close ± ATR × multiplier`
    (1.5× for candlestick patterns, 2× for structural patterns).
11. **Pattern history table** — only shows columns for patterns that actually fired in the last
    20 bars ("dynamic columns"). Eye icon opens zoomed chart modal for that bar.
12. **No auto-trading** — v1 is read-only screening.
13. **Health check** uses Instrument Search (not `UserApi.getProfile()` — that requires a static IP).

## API Response Structure
The `/api/analyze` endpoint returns:
- `candles` — array of `{ts, open, high, low, close, volume, turnover}`
- `latest_indicators` — 15 key TA values (RSI, MACD, BB, ATR, etc.)
- `latest_patterns` — map of pattern name → boolean for the latest bar
- `pattern_history` — last 20 bars with per-pattern booleans, `swing_pct`, `projected_target`, `projected_dir`
- `insights` / `summaries` — why-this-stock checks (value, threshold, pass, phrase) + per-group takeaways
- `fundamentals` — `{pe_ttm, pb, roe, roce, ttm_pat}` or `null` when unavailable
- `markers` — `{ts, pattern, direction}` for chart visualizations
- `nearest_resistance` / `nearest_support` — nearest swing point levels

## Milestones
1. **M1 — Skeleton & Data** ✅ Repo structure, Upstox API data fetching.
2. **M2 — Indicators** ✅ pandas-ta → ported to `technicalindicators` in TS.
3. **M3 — Engine** ✅ YAML DSL evaluator, 7 strategies. **Removed** in favour of
   the insights engine (`insights.ts`) — single-stock app, no universe scan.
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
7. **M7 — Upstox data source** ✅ Replaced `stock-nse-india` sidecar with `upstox-js-sdk`
   + Analytics Token. `nse_server/` deleted. Daily token expiry solved (1-year token).

## Open Items (need user input)
1. ~~**Upstox token refresh**~~ ✅ Solved — Analytics Token is valid for 1 year.
2. ~~**Fundamentals in UI**~~ ✅ Feeds the Why-this-stock Insights card.
3. **Alert destination** — Telegram bot token + chat ID, Gmail app password.
4. **Backtest scope** — confirmed for v1, not yet built.
5. **Universe size cap** — full ~5500 stocks vs Nifty 500 cap.
6. **TS tests** — Python test files deleted. Need to port golden-vector tests.
7. **Alerts re-implementation** — old Python alert stubs deleted; needs TS rewrite.

## Compliance / Guardrails
- Respect Upstox ToS: no redistribution of raw data outside personal use.
- Cache locally only; no public hosting of screener results.
- No auto-trading / order placement in v1. Analytics Token is read-only anyway.
- API keys never committed; `.env` is gitignored.
