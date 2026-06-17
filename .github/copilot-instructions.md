# NSE-Screener — Copilot Instructions

## Overview
Daily EOD stock screener for NSE/BSE equities. Technical analysis + chart pattern
detection + strategy evaluation, served via React+MUI web UI.

## Tech Stack
- **Language**: TypeScript end-to-end (no Python)
- **Data source**: stock-nse-india npm package (auth-free Node.js sidecar)
- **Indicators**: technicalindicators v3 npm package
- **Backend**: Express 5 (`server/src/index.ts`, port 8000)
- **Frontend**: React 19 + MUI 6 + lightweight-charts 4 + Vite 6 (port 5173)
- **Sidecar**: Node.js native http server (`nse_server/server.ts`, port 3001)
- **Startup**: `npm start` runs all 3 via concurrently

## Architecture
```
Browser (port 5173) ──/api──→ Express (8000) ──HTTP──→ NSE Sidecar (3001)
                                      │
                          technicalindicators → indicators → patterns → strategies
```
- Frontend never calls NSE sidecar directly; everything goes through Express.
- Express fetches raw OHLCV from sidecar, computes indicators server-side, returns JSON.

## Conventions
- **No code comments** in source files unless the pattern is non-obvious.
- **Import style**: React/MUI first, then local components, then types.
- **Naming**: camelCase for TS.
- **Config**: YAML strategies in config/strategies/, .env for secrets (gitignored).
- **All strategy rule files** must be .yaml in config/strategies/.

## Running
```sh
# Single command starts all 3 services:
npm start

# Individual:
cd nse_server && npx tsx server.ts        # sidecar :3001
cd server   && npx tsx src/index.ts       # API      :8000
cd frontend && npm run dev                # UI       :5173
```

Test the API directly:
```sh
curl "http://localhost:8000/api/analyze?symbol=TCS&years=2&timeframe=daily"
curl "http://localhost:8000/api/analyze?symbol=TCS&years=2&timeframe=weekly"
curl "http://localhost:8000/api/analyze?symbol=TCS&years=3&timeframe=monthly"
```

## Key Behavior Rules
1. **Sidecar must be running** before Express or frontend can fetch data.
2. **Daily data** uses `/historical-daily` endpoint (not chartType=C, which returns empty).
3. **Intraday data** uses `/historical` with chartType=I&interval=5.
4. **Pattern detection** runs server-side in `server/src/indicators/`.
5. **Triangle detection** uses independent `_local_peaks`/`_local_troughs` (neighbor comparison),
   not the `center=True` swing detector — that's too strict for triangle formation.
6. **All 7 strategies** are evaluated for every symbol (pass/fail per strategy).
7. **Timeframe support** — daily (default), weekly, monthly. Weekly/monthly resample daily
   data server-side via date grouping. Indicators re-computed on aggregated data.
8. **Pattern markers** on the chart are toggleable (default off). Markers follow convention:
   bullish = green arrowUp below bar, bearish = red arrowDown above bar, neutral = yellow circle.
9. **S/R computation** — nearest swing high above close (resistance) and swing low below close
   (support) computed from swing_high/swing_low columns.
10. **Projected targets** — for bars with patterns, computes target = close ± ATR × multiplier
    (1.5× for candlestick patterns, 2× for structural patterns).
11. **Pattern history table** — only shows columns for patterns that actually fired in the last
    20 bars ("dynamic columns"). Eye icon opens zoomed chart modal for that bar.
12. **No auto-trading** — v1 is read-only screening.

## API Response Structure
The `/api/analyze` endpoint returns:
- `candles` — array of {ts, open, high, low, close, volume, turnover}
- `latest_indicators` — 15 key TA values (RSI, MACD, BB, ATR, etc.)
- `latest_patterns` — map of pattern name → boolean for the latest bar
- `pattern_history` — last 20 bars with per-pattern booleans, swing_pct, projected_target, projected_dir
- `strategies` — pass/fail per strategy with failed_rules list
- `markers` — {ts, pattern, direction} for chart visualizations
- `nearest_resistance` / `nearest_support` — nearest swing point levels
