# Timeframe-Adaptive Pattern History — Design Spec

**Date**: 2025-08-09
**Status**: Approved — ready for implementation
**Scope**: Make the pattern-history bar count adaptive to the selected timeframe, by extracting server-side pattern config into a dedicated constants module.

---

## Overview

The pattern history table currently always shows the last 20 bars regardless of
timeframe (`server/src/index.ts:299`). On daily data, 20 bars ≈ 1 month of trading;
on weekly, 20 bars ≈ 5 months; on monthly, 20 bars ≈ 20 months (nearly the whole
dataset). The count should scale with the user's selected timeframe so the "window"
of recent patterns stays comparably useful across daily/weekly/monthly.

Changes:
- Extract server-side pattern/bars config into `server/src/constants.ts`.
- Add `getPatternHistoryBars(timeframe)` returning a timeframe-adaptive count.
- Fix an existing bug: `pat_inv_head_shoulders` ("inverse head & shoulders") is
  currently NOT detected as structural at `index.ts:318` (it matches neither
  `pat_head_` nor the triangle/hh_hl/ll_lh compound check), so it wrongly gets the
  candlestick 1.5× target multiplier instead of the structural 2.0×.

Decisions:
- **Approach B**: a new constants module + adaptive bar count; no API contract or
  frontend changes.
- Bar counts: `daily = 20`, `weekly = 10`, `monthly = 6`.
- The existing `OUTCOME_MAX_BARS = 10` also moves into the constants module.

---

## Files Changed / Created

| Action | File | Purpose |
|--------|------|---------|
| **New**  | `server/src/constants.ts` | All pattern/bars config: multipliers, outcome bars, pattern sets, adaptive history-bar function |
| Modified | `server/src/index.ts` | Import config from constants.ts; replace the inline `20`, multipliers, and `OUTCOME_MAX_BARS`; replace broken structural check with `isStructuralPattern` |

**Total: 1 new file, 1 modified.** No API shape, types, or frontend changes.

---

## New File: `server/src/constants.ts`

Exports (all named; used by index.ts):

```typescript
export const OUTCOME_MAX_BARS = 10;
export const CANDLESTICK_TARGET_MULTIPLIER = 1.5;
export const STRUCTURAL_TARGET_MULTIPLIER = 2.0;
export const PATTERN_HISTORY_BARS: Record<"daily" | "weekly" | "monthly", number> = {
  daily: 20,
  weekly: 10,
  monthly: 6,
};
export function getPatternHistoryBars(timeframe: string): number; // returns PATTERN_HISTORY_BARS[timeframe] ?? 20

export const PATTERN_DIRECTIONS: Record<string, string>; // moved verbatim from index.ts:31-50
export const BULLISH_PATS: Set<string>;                   // moved verbatim from index.ts:52-56
export const BEARISH_PATS: Set<string>;                   // moved verbatim from index.ts:58-62
export const PAT_COLS: string[];                          // moved verbatim from index.ts:64-70
export const STRUCTURAL_PATS: string[];                   // the 11 structural pattern names
export function isStructuralPattern(name: string): boolean; // STRUCTURAL_PATS.includes(name)
```

`STRUCTURAL_PATS` covers exactly the patterns that should use the 2.0× multiplier:
`pat_double_top`, `pat_double_bottom`, `pat_hh_hl`, `pat_ll_lh`,
`pat_head_shoulders`, `pat_inv_head_shoulders`, `pat_breakout_up`,
`pat_breakout_down`, `pat_ascending_triangle`, `pat_descending_triangle`,
`pat_symmetrical_triangle`.

`isStructuralPattern` uses `STRUCTURAL_PATS.includes(name)` — simple and exhaustive,
replacing the fragile prefix/compound predicate at `index.ts:318` and correctly
catching `pat_inv_head_shoulders`.

---

## Modified: `server/src/index.ts`

1. **Remove** lines 29 (`OUTCOME_MAX_BARS`), 31-50 (`PATTERN_DIRECTIONS`),
   52-56 (`BULLISH_PATS`), 58-62 (`BEARISH_PATS`), 64-70 (`PAT_COLS`) — all replaced
   by imports.

2. **Add imports** (after the existing `./engine/confidence.js` import at line 9):
   ```typescript
   import {
     OUTCOME_MAX_BARS, PATTERN_HISTORY_BARS, getPatternHistoryBars,
     PATTERN_DIRECTIONS, BULLISH_PATS, BEARISH_PATS, PAT_COLS,
     CANDLESTICK_TARGET_MULTIPLIER, STRUCTURAL_TARGET_MULTIPLIER, isStructuralPattern,
   } from "./constants.js";
   ```

3. **Replace** line 299:
   ```typescript
   const last20 = Math.max(0, indicatorResults.length - 20);
   ```
   with:
   ```typescript
   const last20 = Math.max(0, indicatorResults.length - getPatternHistoryBars(timeframe));
   ```

4. **Replace** the structural check + multiplier at lines 318-319:
   ```typescript
   const hasStructural = fired.some(p => p.startsWith("pat_double_") || ... );
   const multi = hasStructural ? 2.0 : 1.5;
   ```
   with:
   ```typescript
   const hasStructural = fired.some(isStructuralPattern);
   const multi = hasStructural ? STRUCTURAL_TARGET_MULTIPLIER : CANDLESTICK_TARGET_MULTIPLIER;
   ```

5. `OUTCOME_MAX_BARS` usages at lines 333/342 continue to work via the import —
   no further edits needed there.

---

## Benefits / Trade-offs

| Benefit | Detail |
|---------|--------|
| Adaptive window | Weekly shows ~2.5 months of patterns; monthly shows ~6 months — comparable utility to daily's ~1 month |
| Bug fixed | Inverse H&S now correctly gets 2.0× multiplier |
| Centralized config | Multipliers/counts/pattern lists are discoverable and testable in one module |
| No UI/API change | Frontend already renders `Last {patternHistory.length} bars` dynamically |

| Trade-off | Mitigation |
|-----------|------------|
| Counts are opinionated | Document rationale; trivial to tune later in one place |
| index.ts import surface grows | Import list is explicit and small |

---

## Edge Cases

| Edge | Handling |
|------|----------|
| `timeframe` isn't daily/weekly/monthly | `getPatternHistoryBars` falls back to 20 |
| Fewer bars than the window (short lookback, monthly) | `Math.max(0, length - n)` already clamps; table shows all available |
| `fired` contains only non-structural (candlestick) patterns | hasStructural false → 1.5× (unchanged) |
| A bar fires bullish+bearish simultaneously | No target computed (existing logic, unchanged) |

## What Does NOT Change

- Frontend: no file changes. The label at `PatternSection.tsx:116` adapts automatically.
- API contract (`/api/analyze` response), types, backend routes.
- Indicator computation, resampling, outcome engine.

## Implementation Order

1. Create `server/src/constants.ts`
2. Refactor `server/src/index.ts`
3. Typecheck (`npx tsc -b` from server) + smoke test the three timeframes
