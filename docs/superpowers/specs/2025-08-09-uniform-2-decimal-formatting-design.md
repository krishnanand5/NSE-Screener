# Uniform 2-Decimal Float Formatting — Design Spec

**Date**: 2025-08-09
**Status**: Approved — ready for implementation
**Scope**: Standardize all float displays in the frontend to exactly 2 decimal places.

---

## Overview

The frontend currently renders numeric values with inconsistent precision:
- 2 decimals (LTP, Change%, MACD, ATR, Vol/20MA, Insights values)
- 1 decimal (RSI, ADX, nearest S/R, swing %, forward %, projected target, confidence contribution)
- 0 decimals (52-week high/low, ConfidenceModal score/weight, pattern-table confidence)

Goal: **every float display uses exactly 2 decimals** (`xx.xx`), including whole
numbers ("55" → "55.00", "₹2510" → "₹2510.00").

User decisions:
1. **Always 2 decimals** — trailing zeros are shown, not trimmed.
2. **Charts excluded** — lightweight-charts renders its own axis labels.
3. **Shared helper** — a single `fmt2` util in a new module; all call sites use it.

---

## Files Changed / Created

| Action | File | Purpose |
|--------|------|---------|
| **New**  | `frontend/src/format.ts` | Exports `fmt2(v: number): string` → `v.toFixed(2)` |
| Modified | `frontend/src/components/MetricsPanel.tsx` | 9 metric values → `fmt2` |
| Modified | `frontend/src/components/InsightsCard.tsx` | Replace local `fmtValue` with `fmt2` |
| Modified | `frontend/src/components/PatternSection.tsx` | 6 numeric displays → `fmt2` |
| Modified | `frontend/src/components/ConfidenceModal.tsx` | score, contribution, weight → `fmt2` |

**Total: 1 new file, 4 modified.** No API, server, chart, or type changes.

---

## New File: `frontend/src/format.ts`

```typescript
export function fmt2(v: number): string {
  return v.toFixed(2);
}
```

- No comments — the rule is self-evident.
- No other exports. Exact numbers (not thresholds) only.

---

## Per-Component Changes

### MetricsPanel.tsx
Swap the following `.toFixed(n)` calls to `fmt2(...)`:
| Metric | Current | After |
|--------|---------|-------|
| LTP | `close.toFixed(2)` | `fmt2(close)` |
| Change | `changePct.toFixed(2)` | `fmt2(changePct)` |
| RSI(14) | `rsi_14?.toFixed(1)` | `fmt2(rsi_14)` |
| MACD | `macd?.toFixed(2)` | `fmt2(macd)` |
| ADX(14) | `adx_14?.toFixed(1)` | `fmt2(adx_14)` |
| ATR(14) | `atr_14?.toFixed(2)` | `fmt2(atr_14)` |
| Vol / 20MA | `vol_ratio_20.toFixed(2) + "x"` | `fmt2(vol_ratio_20) + "x"` |
| 52W High | `hi_52w.toFixed(0)` | `fmt2(hi_52w)` |
| 52W Low | `lo_52w.toFixed(0)` | `fmt2(lo_52w)` |

All decorative prefixes/suffixes (`₹`, `+`, `%`, `x`) stay at the call site unchanged.

### InsightsCard.tsx
- Delete the local `fmtValue` function (which currently returns whole numbers as-is).
- Import `fmt2` from `../format`.
- Value cell: `{c.value != null ? fmt2(c.value) : "—"}`.

### PatternSection.tsx
| Display | Current | After |
|---------|---------|-------|
| Nearest R chip | `nearestResistance.toFixed(1)` | `fmt2(nearestResistance)` |
| Nearest S chip | `nearestSupport.toFixed(1)` | `fmt2(nearestSupport)` |
| Confidence col | `confidence.toFixed(0)` | `fmt2(confidence)` |
| To Swing | `swing_pct.toFixed(1)` | `fmt2(swing_pct)` |
| Fwd% | `forward_return_pct.toFixed(1)` | `fmt2(forward_return_pct)` |
| Potential Target | `projected_target.toFixed(1)` | `fmt2(projected_target)` |

Sign prefixes (`+`), `%`, and arrow decorations are untouched — only digit precision
changes. Confidence `+17` → `+17.00%`.

### ConfidenceModal.tsx
| Display | Current | After |
|---------|---------|-------|
| Header score | `score.toFixed(0)` | `fmt2(score)` |
| Footer score | `score.toFixed(0)` | `fmt2(score)` |
| Contribution | `contribution.toFixed(1)` | `fmt2(contribution)` |
| Weight | `(weight * 100).toFixed(0)` | `fmt2(c.weight * 100)` |

Score `+17%` → `+17.00%`; weight `30%` → `30.00%`. `rawValue` strings (server-authored,
e.g. "66.2 (Bullish)") are **untouched**.

---

## Explicitly Out of Scope

- **Chart axes** — lightweight-charts renders price/volume axis labels; excluded by decision.
- **SymbolInput number field** — which years selector is an input, not a display.
- **Server-side strings** — `InsightsCard` `c.threshold` ("< 25", "> 15%") and
  `ConfidenceModal` `c.rawValue`; these are authored in `server/src/engine/*` and remain as-is.
- **`₹` / `+` / `%` / `x` decorations** — remain at call sites.

---

## Verification

- `cd frontend && npx tsc --noEmit` (repo's typecheck gate) must pass.
- Manual spot-check on a symbol (e.g. TCS): all four components show `xx.xx` values,
  whole numbers show trailing zeros (`₹2510.00`), confidence/weight show `xx.00%`.

## Unknowns / Risks

- None significant. The change is display-only; no logic or data is altered.
- `fmt2` trivially wraps `toFixed(2)`; no rounding surprises (JS `toFixed` behavior unchanged).

## Implementation Order

1. Create `frontend/src/format.ts`
2. Update `MetricsPanel.tsx`
3. Update `InsightsCard.tsx`
4. Update `PatternSection.tsx`
5. Update `ConfidenceModal.tsx`
6. `cd frontend && npx tsc --noEmit` + browser spot-check