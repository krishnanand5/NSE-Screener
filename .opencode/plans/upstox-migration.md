# Migration Plan: stock-nse-india → Upstox Analytics Token

## Goal
Replace the `nse_server/` sidecar (auth-free `stock-nse-india` scraping) with direct
Upstox API calls via the Node.js SDK (`upstox-js-sdk`) using the Analytics Token.
This eliminates the sidecar process, gives official API access, and enables
fundamentals (which the old sidecar never provided well).

---

## Step-by-Step

### 1. Add `UPSTOX_ANALYTICS_TOKEN` to `.env.example` and `.env`

`.env.example`:
```
# Upstox (replaces NSE sidecar)
UPSTOX_ANALYTICS_TOKEN=
```
Remove `NSE_SERVER_HOST` and `NSE_SERVER_PORT` — no longer needed.

`.env`:
```
UPSTOX_ANALYTICS_TOKEN=<your-token>
```

### 2. Install `upstox-js-sdk` in server/

```bash
cd server && npm install upstox-js-sdk
```

### 3. Create `server/src/data/upstox_client.ts`

This replaces `nse_client.ts` entirely. The new client must:

- Read `UPSTOX_ANALYTICS_TOKEN` from `process.env`
- Configure the SDK's `OAUTH2` authentication with the Analytics Token
- Expose methods with the same signatures as the old `NseClient` so `index.ts` needs minimal changes

**Method mapping:**

| Old NseClient method | Upstox replacement |
|---|---|
| `isRunning()` | Call any lightweight API (e.g. `UserApi.getProfile()`) to verify connectivity |
| `getDailyData(symbol, start, end)` | `HistoryV3Api.getHistoricalCandleData1(instrumentKey, "days", "1", toDate, fromDate)` |
| `getAllSymbols()` | Paginated instrument search with `?segments=EQ&exchanges=NSE`, max 30/page — cache result |
| `getSymbolInfo(symbol)` | Instrument search with `?query={symbol}&segments=EQ` → first result |
| `getEquityDetails(symbol)` | `MarketQuoteApi.getFullMarketQuote(instrumentKey)` — OHLC, depth, last price, volume |
| `getCorporateInfo(symbol)` | Fundamentals APIs — Company Profile + Corporate Actions (bonus: Balance Sheet, Ratios) |

**Key design decisions:**

#### SDK usage
The `upstox-js-sdk` exports are CommonJS with callback-based APIs. The new client must promisify them for `async/await` compatibility:

```ts
function promisify<T>(fn: (...args: any[]) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    fn((error: any, data: T) => {
      if (error) reject(error);
      else resolve(data);
    });
  });
}
```

#### Instrument key resolver
Upstox identifies instruments by `instrument_key` (e.g. `NSE_EQ|INE002A01018`), not trading symbols.
Need a resolver:
- On first request, call instrument search with `?query={symbol}&segments=EQ&exchanges=NSE`
- Cache result (symbol → instrument_key + ISIN) in a `Map` for subsequent calls

#### Data format transformation
`index.ts` line 165-173 currently expects:
```ts
{ mtimestamp, chOpeningPrice, chTradeHighPrice, chTradeLowPrice, chClosingPrice, chTotTradedQty, chTotTradedVal }
```

Upstox V3 returns candles as arrays:
```json
["2025-01-01T00:00:00+05:30", 53.1, 53.95, 51.6, 52.05, 235519861, 0]
//  [0] ts    [1] open  [2] high  [3] low  [4] close   [5] volume  [6] oi
```

The new `getDailyData()` must transform Upstox arrays to the old object format so `index.ts` lines 165-173 work unchanged.

### 4. Update `server/src/index.ts`

**Minimal changes:**

| Line | Change |
|---|---|
| 6 | `import { UpstoxClient } from "./data/upstox_client.js"` instead of `NseClient` |
| 25 | `const client = new UpstoxClient()` |
| 122-126 | `/api/health`: check Upstox connectivity instead of sidecar — rename response field |
| 129-135 | `/api/validate/:symbol`: use `getSymbolInfo` → check if search returns results |

### 5. Remove the NSE sidecar

- Delete `nse_server/` directory
- Remove from root `package.json` `npm start` script (reduce from 3 services to 2):
  ```json
  "start": "npx concurrently -n api,ui -c green,yellow \"cd server && npx tsx src/index.ts\" \"cd frontend && npm run dev\""
  ```

### 6. Remove `stock-nse-india` references

- Delete `server/src/data/nse_client.ts`
- No other files reference `stock-nse-india` directly (it's only in `nse_server/`)

### 7. Update `AGENTS.md`

- Update Architecture diagram: remove sidecar, show direct Upstox
- Remove "Upstox token refresh" open item — solved by Analytics Token
- Update "Fundamentals provider" open item — partially solved

### 8. Update `server/src/types.ts`

`HealthResponse` type: rename `nse_server` to `upstox`

### 9. Verify end-to-end

1. `npm start` — should start only 2 services (API + UI)
2. `curl "http://localhost:8000/api/health"` — `{"status":"ok","upstox":true}`
3. `curl "http://localhost:8000/api/analyze?symbol=TCS&years=2&timeframe=daily"` — full response
4. Test weekly/monthly timeframes
5. Verify pattern markers, strategies, S/R levels still work

---

## Sidecar → Upstox API Mapping (detailed)

### `GET /health`
**Old**: `fetch("http://127.0.0.1:3001/health")`
**New**: Call `UserApi.getProfile()` — lightweight, verifies auth works

### `GET /symbols`
**Old**: `nse.getAllStockSymbols()` → array of strings like `["RELIANCE", "TCS", ...]`
**New**: 
- Paginated instrument search with `?segments=EQ&exchanges=NSE`
- Cache full list in memory (doesn't change intraday)
- Return just the `trading_symbol` strings to match old interface

### `GET /historical-daily/:symbol?start=...&end=...`
**Old**: `nse.getEquityHistoricalData(symbol, {start, end})` returns:
```json
[{ "data": [{ "mtimestamp": "...", "chOpeningPrice": "...", ... }] }]
```
**New**: `getHistoricalCandleData1(instrumentKey, "days", "1", toDate, fromDate)` returns:
```json
{ "data": { "candles": [["2025-01-01T...", 53.1, 53.95, 51.6, 52.05, 235519861, 0], ...] } }
```
**Transform** in `getDailyData()`: map each array element to the object format `index.ts` expects.

### `GET /symbol-info/:symbol`
**Old**: `nse.getEquitySymbolInfo(symbol)` → `{ description: "Reliance Industries Ltd", ... }`
**New**: Instrument search with `?query={symbol}&segments=EQ&exchanges=NSE` → first result's `name`

### `GET /equity/:symbol`
**Old**: `nse.getEquityDetails(symbol)` — rarely used in current codebase
**New**: `getFullMarketQuote(instrumentKey)` — OHLC, last price, volume, circuit limits, bid/ask depth

### `GET /corporate/:symbol`
**Old**: `nse.getEquityCorporateInfo(symbol)` — limited corporate info
**New**: Upstox Fundamentals APIs — huge upgrade:
- Company Profile (sector, market cap)
- Balance Sheet, Cash Flow, Income Statement
- Key Ratios (P/E, P/B, ROE, ROA, ROCE, EV/EBITDA)
- Corporate Actions (dividends, splits, bonuses)
- Competitors
All queried by ISIN (retrieved during instrument key resolution).

---

## Risk Mitigation

| Risk | Mitigation |
|---|---|
| `upstox-js-sdk` callback API | Wrap in `Promise` constructor helpers for async/await |
| Instrument key needed before data calls | Build resolver with in-memory cache, call it first if key unknown |
| Rate limits (50/sec) | Fine for single-stock UI. Add 20ms delay between symbols for batch screening |
| Analytics Token expiry (1yr) | Add startup check: verify token works, log warning if 401 |
| SDK CommonJS vs project ESM | Node's ESM-CJS interop handles `import` of CJS packages |
| Missing turnover in V3 candles | Upstox V3 candles return `oi` at index 6, not turnover. Use `getFullMarketQuote()` for turnover if needed per bar |
| Upstox API unavailability | Catch errors gracefully, return 503 with meaningful message |

---

## Files Changed

| Action | File |
|---|---|
| **CREATE** | `server/src/data/upstox_client.ts` |
| **DELETE** | `server/src/data/nse_client.ts` |
| **DELETE** | `nse_server/` (entire directory) |
| **MODIFY** | `server/package.json` — add `upstox-js-sdk` dependency |
| **MODIFY** | `.env.example` — add `UPSTOX_ANALYTICS_TOKEN`, remove `NSE_SERVER_*` |
| **MODIFY** | `.env` — add real token, remove sidecar vars |
| **MODIFY** | `server/src/index.ts` — import new client, update health response |
| **MODIFY** | `server/src/types.ts` — rename `nse_server` → `upstox` in HealthResponse |
| **MODIFY** | `package.json` (root) — update `npm start` to run 2 services |
| **MODIFY** | `AGENTS.md` — update architecture, open items, key behavior rules |

---

## Rollback Plan

If something breaks:
1. Restore `nse_server/` from git
2. Revert `server/src/index.ts` to import `NseClient` from `nse_client.ts`
3. Revert `.env.example` / `.env`
4. Revert root `package.json` `npm start` to 3 services
5. `npm install` in `nse_server/`
6. The old sidecar is independent — no database migration, no irreversible changes
