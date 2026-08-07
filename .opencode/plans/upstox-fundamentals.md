# Plan: Activate Value & Quality Strategies via Upstox Fundamentals

## Goal
Activate the 2 dead strategies (`value.yaml`, `quality.yaml`) by populating their
fundamental fields into the strategy evaluation row from the Upstox Fundamentals API.

**Activation happens in one place:** removing the `debt_to_equity` rules
(changes #4/#5 below). Everything else is plumbing. Without #4/#5 the strategies
stay dead even if the data flows.

## Field mapping (verified live for TCS)

| Strategy field | Source | Example (TCS) |
|---|---|---|
| `pe_ttm` | Key Ratios → `P/E` | 17.13 |
| `pb` | Key Ratios → `P/B` | 7.99 |
| `roe` | Key Ratios → `ROE` (**strip `%`**) | 45.89 |
| `roce` | Key Ratios → `ROCE` (**strip `%`**) | 55.21 |
| `ttm_pat` | Income Statement → `net_profit` (latest) | 49,454 |

Shape notes (verified live for TCS): Key Ratios rows use `company_value` (not
`value`); Income Statement nests categories under `data.incomeStatement`, each
with a `history` array (latest first), and `net_profit`'s `history[0].value` is
the current annual figure.

Caveat: `ttm_pat` is the latest **annual** `net_profit`, not a literal
trailing-twelve-months figure. Harmless for the `ttm_pat > 0` rule; the name
over-promises but renaming would churn `quality.yaml` for no benefit.

`debt_to_equity` is **dropped** (user chose to rely on ROE/ROCE only — the balance
sheet only exposes `total_asset`/`total_liability`, no precise debt line, so the
proxy mis-scores low-debt companies).

## Critical gotcha (verified)
`getBalanceSheet()` and `getIncomeStatement()` **time out (30s+) unless an explicit
opts object is passed**. Verified:
- `f.getBalanceSheet(isin, cb)` → TIMEOUT
- `f.getBalanceSheet(isin, {type:'consolidated'}, cb)` → OK (~1.2s)
- `f.getBalanceSheet(isin, {}, cb)` → OK

Root cause: SDK builds `queryParams = { type: opts['type'], ... }` — passing the
callback in the `opts` position yields `{type: undefined}`, hanging the request.
**Always pass an explicit opts object.**

## Changes

### 1. `server/src/data/upstox_client.ts` — add `getFundamentals(symbol)` + pure `normalizeFundamentals`

Add near the top of the file (after `promisify`):

```ts
export interface Fundamentals {
  pe_ttm: number;
  pb: number;
  roe: number;
  roce: number;
  ttm_pat: number;
}

export function normalizeFundamentals(raw: Record<string, unknown>): Fundamentals | null {
  const num = (v: unknown): number => {
    if (v === null || v === undefined) return NaN;
    const n = parseFloat(String(v).trim().replace(/%$/, ""));
    return Number.isNaN(n) ? NaN : n;
  };
  const pe_ttm = num(raw.pe_ttm);
  const pb = num(raw.pb);
  const roe = num(raw.roe);
  const roce = num(raw.roce);
  const ttm_pat = num(raw.ttm_pat);
  if ([pe_ttm, pb, roe, roce, ttm_pat].some(Number.isNaN)) return null;
  return { pe_ttm, pb, roe, roce, ttm_pat };
}
```

Extraction is deliberately kept inside `getFundamentals` (API-shape dependent,
not unit-testable offline); `normalizeFundamentals` is the pure, testable seam.

In the `UpstoxClient` class:
- Add `private fundamentalsCache = new Map<string, { data: Fundamentals | null; ts: number }>();`
- Add constant `private static FUND_TTL_MS = 86_400_000;` (24h)

```ts
async getFundamentals(symbol: string): Promise<Fundamentals | null> {
  const upper = symbol.toUpperCase();
  const cached = this.fundamentalsCache.get(upper);
  if (cached && Date.now() - cached.ts < UpstoxClient.FUND_TTL_MS) return cached.data;

  try {
    const { isin } = await this.resolveInstrument(upper);
    if (!isin) return null;
    const [kr, is] = await Promise.all([
      promisify((cb) => this.fundamentals.getKeyRatios(isin, cb)),
      promisify((cb) => this.fundamentals.getIncomeStatement(isin, { type: "consolidated" }, cb)),
    ]);
    const pick = (rows: any[], name: string) =>
      rows.find((r) => String(r?.name).toLowerCase() === name.toLowerCase())?.company_value;
    const raw = {
      pe_ttm: pick(kr?.data || [], "P/E"),
      pb: pick(kr?.data || [], "P/B"),
      roe: pick(kr?.data || [], "ROE"),
      roce: pick(kr?.data || [], "ROCE"),
      ttm_pat: (is?.data?.incomeStatement || []).find((r) => r?.category === "net_profit")?.history?.[0]?.value,
    };
    const out = normalizeFundamentals(raw);
    this.fundamentalsCache.set(upper, { data: out, ts: Date.now() });
    return out;
  } catch {
    return null; // do not 500 the analyze request
  }
}
```

Cache lives **here**, keyed by symbol alone (not `symbol:years:timeframe`), so the
1h response cache in `index.ts` doesn't re-fire 2 API calls every hour. 24h TTL
matches fundamentals' slow drift.

### 2. `server/src/data/fundamentals.test.ts` — unit test for `normalizeFundamentals`

Create the file:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeFundamentals } from "./upstox_client.js";

test("strips % from ROE/ROCE and parses floats", () => {
  const f = normalizeFundamentals({ pe_ttm: "17.13", pb: "7.99", roe: "45.89%", roce: "55.21%", ttm_pat: "49454" });
  assert.deepEqual(f, { pe_ttm: 17.13, pb: 7.99, roe: 45.89, roce: 55.21, ttm_pat: 49454 });
});

test("returns null when a field is missing or non-numeric", () => {
  assert.equal(normalizeFundamentals({ pe_ttm: "17.13", pb: "7.99", roe: "45.89%", roce: "N/A", ttm_pat: "49454" }), null);
  assert.equal(normalizeFundamentals({ pe_ttm: "17.13", pb: "7.99" }), null);
});
```

Run from `server/`: `npx tsx --test src/data/fundamentals.test.ts`
Expected: 2 tests pass. (`upstox_client.ts` loads dotenv at import — the token
warning is harmless in the test.)

### 3. `server/src/index.ts` — inject fundamentals into strategy row + `fundamentals_available`

In `/api/analyze`, anchor to the strategy loop (`for (const fname of strategyFiles.sort())`,
NOT a line number), fetch once per analyze call:

```ts
const fund = await client.getFundamentals(symbol);
...
const row: Record<string, any> = {};
for (const key of Object.keys(latest)) {
  row[key] = (latest as any)[key];
}
row.close = candles[candles.length - 1]?.close ?? 0;
if (fund) Object.assign(row, fund);

const { passed, failed } = evaluateRow(row, rules);
```

Add to the response:

```ts
fundamentals_available: fund !== null,
```

If `fund` is `null`, strategies silently fail (rules.ts:36 returns `false` for
undefined cols) — the flag is the only signal that data was missing.

### 4. `server/src/types.ts` — extend `AnalyzeResponse`

Add `fundamentals_available: boolean;` to `AnalyzeResponse` (after `support_levels`).

### 5. `config/strategies/value.yaml` — remove rule (ACTIVATION)
- Delete line: `  - debt_to_equity < 0.5`

### 6. `config/strategies/quality.yaml` — remove rule (ACTIVATION)
- Delete line: `  - debt_to_equity < 0.3`

### 7. Docs & cleanup
- `AGENTS.md` — update the stale line "Not yet wired into the UI — raw data
  available via `getCorporateInfo`" → note that fundamentals now feed the Value/
  Quality strategy rules.
- Delete temp files: `server/fund_t.mjs`, `server/fund_t2.mjs` (untracked cruft
  from the field-mapping investigation).

## Out of scope
- `turnover` always `null` (V3 candle idx 6 is `oi`) — unused by indicators/strategies
- `getAllSymbols()` broken + dead methods (`getEquityDetails`, `getCorporateInfo`) — separate cleanup
- Fundamentals in the UI — separate follow-up (AGENTS.md open item #2)

## Verification
1. Unit: `cd server && npx tsx --test src/data/fundamentals.test.ts` → 2 pass
2. TCS: `quality` should pass (ROE 45.89 > 18, ROCE 55.21 > 20, ttm_pat > 0);
   `value` fails with `pb < 3` in `failed_rules`
3. `curl "http://localhost:8000/api/analyze?symbol=TCS&years=1&timeframe=daily"` →
   check `strategies` + `fundamentals_available: true`
4. No 500s when fundamentals unavailable (e.g. a symbol with no ISIN) →
   `fundamentals_available: false`
5. Other 5 strategies unchanged
6. Repeat TCS analyze → cached (no extra Upstox fundamentals calls within 24h)
