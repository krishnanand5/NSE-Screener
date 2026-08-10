# Timeframe-Adaptive Pattern History Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the pattern-history bar count adaptive to the selected timeframe and consolidate server-side pattern config into a dedicated constants module.

**Architecture:** A new `server/src/constants.ts` holds all pattern/bars config (history bar counts per timeframe, target multipliers, outcome max bars, pattern name sets, and helper functions). `server/src/index.ts` imports from it, removing its inline constants and fixing the inverse-H&S structural-detection bug. No API/frontend changes.

**Tech Stack:** TypeScript 5.8 (server), Express 5.

## Global Constraints

- No code comments in source files unless the pattern is non-obvious.
- No frontend/API/type changes. No new npm dependencies.
- Bar counts are exactly: `daily=20`, `weekly=10`, `monthly=6`; unknown timeframes fall back to `20`.
- Multipliers exactly: candlestick `1.5`, structural `2.0`.
- `isStructuralPattern` must correctly include `pat_inv_head_shoulders` (the bug fix).
- Pattern sets/directions move VERBATIM from index.ts to constants.ts (no reordering/renaming).
- Verification: `npx tsc --noEmit` from `server/` + a live smoke test of `/api/analyze` for all three timeframes. No unit-test framework exists.

---

### Task 1: Create `server/src/constants.ts`

**Files:**
- Create: `server/src/constants.ts`

**Interfaces:**
- Consumes: nothing.
- Produces (all named exports, consumed by index.ts in Task 2):
  ```typescript
  export const OUTCOME_MAX_BARS: number;                          // 10
  export const CANDLESTICK_TARGET_MULTIPLIER: number;             // 1.5
  export const STRUCTURAL_TARGET_MULTIPLIER: number;              // 2.0
  export const PATTERN_HISTORY_BARS: Record<"daily" | "weekly" | "monthly", number>;  // { daily: 20, weekly: 10, monthly: 6 }
  export function getPatternHistoryBars(timeframe: string): number;  // PATTERN_HISTORY_BARS[timeframe] ?? 20
  export const PATTERN_DIRECTIONS: Record<string, string>;
  export const BULLISH_PATS: Set<string>;
  export const BEARISH_PATS: Set<string>;
  export const PAT_COLS: string[];
  export const STRUCTURAL_PATS: string[];                        // 11 structural names incl. pat_inv_head_shoulders
  export function isStructuralPattern(name: string): boolean;    // STRUCTURAL_PATS.includes(name)
  ```

- [ ] **Step 1: Write the constants module**

Create `server/src/constants.ts`:

```typescript
export const OUTCOME_MAX_BARS = 10;

export const CANDLESTICK_TARGET_MULTIPLIER = 1.5;
export const STRUCTURAL_TARGET_MULTIPLIER = 2.0;

export const PATTERN_HISTORY_BARS: Record<"daily" | "weekly" | "monthly", number> = {
  daily: 20,
  weekly: 10,
  monthly: 6,
};

export function getPatternHistoryBars(timeframe: string): number {
  return PATTERN_HISTORY_BARS[timeframe as keyof typeof PATTERN_HISTORY_BARS] ?? 20;
}

export const PATTERN_DIRECTIONS: Record<string, string> = {
  pat_doji: "neutral",
  pat_hammer: "bullish",
  pat_shooting_star: "bearish",
  pat_marubozu_bull: "bullish",
  pat_marubozu_bear: "bearish",
  pat_engulfing_bull: "bullish",
  pat_engulfing_bear: "bearish",
  pat_double_top: "bearish",
  pat_double_bottom: "bullish",
  pat_hh_hl: "bullish",
  pat_ll_lh: "bearish",
  pat_head_shoulders: "bearish",
  pat_inv_head_shoulders: "bullish",
  pat_breakout_up: "bullish",
  pat_breakout_down: "bearish",
  pat_ascending_triangle: "bullish",
  pat_descending_triangle: "bearish",
  pat_symmetrical_triangle: "neutral",
};

export const BULLISH_PATS = new Set([
  "pat_hammer", "pat_marubozu_bull", "pat_engulfing_bull",
  "pat_double_bottom", "pat_hh_hl", "pat_inv_head_shoulders",
  "pat_breakout_up", "pat_ascending_triangle",
]);

export const BEARISH_PATS = new Set([
  "pat_shooting_star", "pat_marubozu_bear", "pat_engulfing_bear",
  "pat_double_top", "pat_ll_lh", "pat_head_shoulders",
  "pat_breakout_down", "pat_descending_triangle",
]);

export const PAT_COLS = [
  "pat_doji", "pat_hammer", "pat_shooting_star", "pat_marubozu_bull", "pat_marubozu_bear",
  "pat_engulfing_bull", "pat_engulfing_bear", "pat_double_top", "pat_double_bottom",
  "pat_hh_hl", "pat_ll_lh", "pat_head_shoulders", "pat_inv_head_shoulders",
  "pat_breakout_up", "pat_breakout_down", "pat_ascending_triangle",
  "pat_descending_triangle", "pat_symmetrical_triangle",
];

export const STRUCTURAL_PATS = [
  "pat_double_top", "pat_double_bottom",
  "pat_hh_hl", "pat_ll_lh",
  "pat_head_shoulders", "pat_inv_head_shoulders",
  "pat_breakout_up", "pat_breakout_down",
  "pat_ascending_triangle", "pat_descending_triangle", "pat_symmetrical_triangle",
];

export function isStructuralPattern(name: string): boolean {
  return STRUCTURAL_PATS.includes(name);
}
```

- [ ] **Step 2: Typecheck**

Run:
```bash
cd server && npx tsc --noEmit
```
Expected: PASS (module compiles standalone; nothing imports it yet).

- [ ] **Step 3: Commit**

```bash
git add server/src/constants.ts
git commit -m "feat: add server pattern constants module with timeframe-adaptive bars"
```

---

### Task 2: Refactor `server/src/index.ts` to use the constants module

**Files:**
- Modify: `server/src/index.ts`

**Interfaces:**
- Consumes: all exports from `./constants.js` (Task 1).
- Produces: `/api/analyze` returns `pattern_history` of length `getPatternHistoryBars(timeframe)` rows; inverse-H&S structural detection correct.

- [ ] **Step 1: Add imports**

After the line 9 import (`import { computeConfidenceBreakdown } from "./engine/confidence.js";`), add:

```typescript
import {
  OUTCOME_MAX_BARS,
  CANDLESTICK_TARGET_MULTIPLIER,
  STRUCTURAL_TARGET_MULTIPLIER,
  PATTERN_HISTORY_BARS,
  getPatternHistoryBars,
  PATTERN_DIRECTIONS,
  BULLISH_PATS,
  BEARISH_PATS,
  PAT_COLS,
  isStructuralPattern,
} from "./constants.js";
```

(Add after the existing imports block, keeping relative-import grouping together.)

- [ ] **Step 2: Remove the inline constant and pattern set definitions**

Delete these blocks from `server/src/index.ts`:
- Line 29: `const OUTCOME_MAX_BARS = 10;`
- Lines 31-50: the `PATTERN_DIRECTIONS` object
- Lines 52-56: `const BULLISH_PATS = new Set([...]);`
- Lines 58-62: `const BEARISH_PATS = new Set([...]);`
- Lines 64-70: `const PAT_COLS = [...];`

The file should now have no local definitions of these names (they come from the import).

- [ ] **Step 3: Replace the hardcoded history window**

Replace line 299:
```typescript
const last20 = Math.max(0, indicatorResults.length - 20);
```
with:
```typescript
const last20 = Math.max(0, indicatorResults.length - getPatternHistoryBars(timeframe));
```

- [ ] **Step 4: Replace the structural check and multiplier**

Replace lines 318-319:
```typescript
const hasStructural = fired.some(p => p.startsWith("pat_double_") || p.startsWith("pat_head_") || p.startsWith("pat_breakout_") || p.startsWith("pat_") && (p.includes("triangle") || p.includes("hh_hl") || p.includes("ll_lh")));
const multi = hasStructural ? 2.0 : 1.5;
```
with:
```typescript
const hasStructural = fired.some(isStructuralPattern);
const multi = hasStructural ? STRUCTURAL_TARGET_MULTIPLIER : CANDLESTICK_TARGET_MULTIPLIER;
```

- [ ] **Step 5: Verify remaining references resolve via imports**

Confirm `OUTCOME_MAX_BARS` (lines ~333, ~342), `PAT_COLS` (lines ~252, ~259, ~305, ~309), `BULLISH_PATS` (line ~314), `BEARISH_PATS` (line ~315), `PATTERN_DIRECTIONS` (line ~261) all now resolve to the imported bindings. The server runs via tsx (ESM, `.js` extension imports), so the `./constants.js` specifier is correct.

Run:
```bash
cd server && npx tsc --noEmit
```
Expected: PASS — no unresolved-name or module-resolution errors.

- [ ] **Step 6: Typecheck the whole file set**

Run:
```bash
cd server && npx tsc --noEmit
```
Expected: PASS. (Same command; confirms no references remain to removed locals.)

- [ ] **Step 7: Commit**

```bash
git add server/src/constants.ts server/src/index.ts
git commit -m "refactor: use shared pattern constants and timeframe-adaptive history bars"
```

---

### Task 3: Live smoke test — three timeframes

**Files:** none (verification only).

- [ ] **Step 1: Start the server**

Run:
```bash
cd server && (npx tsx src/index.ts > /tmp/nse-server.log 2>&1 &) ; sleep 3
```

- [ ] **Step 2: Verify pattern_history length per timeframe**

Run:
```bash
curl -s "http://localhost:8000/api/analyze?symbol=TCS&years=2&timeframe=daily" | python3 -c "import sys,json; print('daily:', len(json.load(sys.stdin)['pattern_history']))"
curl -s "http://localhost:8000/api/analyze?symbol=TCS&years=2&timeframe=weekly" | python3 -c "import sys,json; print('weekly:', len(json.load(sys.stdin)['pattern_history']))"
curl -s "http://localhost:8000/api/analyze?symbol=TCS&years=2&timeframe=monthly" | python3 -c "import sys,json; print('monthly:', len(json.load(sys.stdin)['pattern_history']))"
```
Expected:
```
daily: 20
weekly: 10
monthly: 6
```
(or fewer if the dataset has fewer bars than the window, e.g. short monthly lookback — never more than the target).

- [ ] **Step 3: Verify the response structure is otherwise intact**

Run:
```bash
curl -s "http://localhost:8000/api/analyze?symbol=TCS&years=1&timeframe=weekly" | python3 -c "import sys,json; d=json.load(sys.stdin); print(sorted(d.keys()))"
```
Expected: the full key set — `symbol, candles, latest_indicators, latest_patterns, pattern_history, insights, summaries, fundamentals, markers, nearest_resistance, nearest_support, resistance_levels, support_levels`.

- [ ] **Step 4: Verify a specific inverse-H&S bar gets 2× (spot check, optional)**

If any `pattern_history` row has `pat_inv_head_shoulders: true` and a `projected_direction`, confirm the multi implied is 2.0 (`target = close ± atr × 2`). If no such row exists, note it and rely on the unit check that `isStructuralPattern("pat_inv_head_shoulders")` returns true (Task 1 Step 2 typecheck plus code review covers the fix).

- [ ] **Step 5: Stop the server and commit any fixes**

Run:
```bash
pkill -f "tsx src/index.ts"
```
Expected: server stopped. If any test in Steps 2-4 fails, fix and commit as a follow-up. If all pass, no commit needed.

---

## Self-Review Notes (for the planner)

- **Spec coverage:** constants module (T1), index refactor incl. inverse-H&S fix (T2), three-timeframe smoke test (T3). All spec sections mapped.
- **No placeholders:** every export listed with exact values; every edit shows the exact old/new code.
- **Type consistency:** `getPatternHistoryBars(timeframe: string)` defined T1 / used T2:299; `isStructuralPattern` defined T1 / used T2:318; import names match T1 exports exactly. `PATTERN_HISTORY_BARS` imported but intentionally unused directly (only via the function) — the import is included for completeness but could be dropped; keep it to match the spec's export surface. Actual usage of the function is what matters.
