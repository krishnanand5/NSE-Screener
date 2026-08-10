# Pivot-Based Pattern Outcome Reversal — Design Spec

**Date**: 2025-08-09
**Status**: Approved — ready for implementation
**Scope**: Replace the current ATR-target/nearest-S/R outcome mechanism for structural
patterns with classic pivot points (R1-R3 / S1-S3). Candlestick patterns keep the
existing ATR-based mechanism unchanged.

---

## Overview

Pattern outcomes (hit / reversed / expired / pending / neutral) are currently decided
in `server/src/engine/outcomes.ts` using a single nearest swing S/R level per side and
an ATR-multiplier target. This is inadequate for breakouts/breakdowns: the nearest S/R
was just crossed by the breakout, so it is meaningless as an invalidation point.

New approach: for **structural patterns** only, compute classic pivot points from the
pattern bar's OHLC and use them as multi-level invalidation (reversal) and profit
(hit) references.

User decisions:
1. Levels = **classic pivot points** (PP, R1-R3, S1-S3), pure arithmetic.
2. Reversal = hybrid: keep the 1× ATR stop (intra-bar) **and** add S3/R3 close cross.
3. Scope extended to **all structural patterns**, not just breakouts.
4. Hit = **intra-bar touch** (high reaches R1 for up, low reaches S1 for down) — same
   trigger style as the current ATR-target mechanism.
5. Dead code removed: the `target` field and `STRUCTURAL_TARGET_MULTIPLIER` die for the
   structural path.

---

## Classic Pivot Points

For a pattern bar with high `h`, low `l`, close `c`:

```
PP  = (h + l + c) / 3
R1  = 2×PP - l          S1 = 2×PP - h
R2  = PP + (h - l)       S2 = PP - (h - l)
R3  = h + 2×(PP - l)     S3 = l - 2×(h - PP)
```

R1 > close > S1 always holds for a normal bar, so R1 is always a valid upside target
and S1 a valid downside target.

---

## Per-Bar Evaluation Order — STRUCTURAL patterns

**Up** (breakout, double bottom, iH&S, ascending Δ, HH/HL):

| Order | Check | Trigger | Result |
|-------|-------|---------|--------|
| 1 | `bar.low ≤ entry - atr` | intra-bar | **Reversed** |
| 2 | `bar.close < pivots.s3` | close | **Reversed** |
| 3 | `bar.high ≥ pivots.r1` | intra-bar | **Hit** |

**Down** (breakdown, double top, H&S, descending Δ, LL/LH):

| Order | Check | Trigger | Result |
|-------|-------|---------|--------|
| 1 | `bar.high ≥ entry + atr` | intra-bar | **Reversed** |
| 2 | `bar.close > pivots.r3` | close | **Reversed** |
| 3 | `bar.low ≤ pivots.s1` | intra-bar | **Hit** |

Reversal always evaluated before hit within a bar (failure signal wins).

---

## Candlestick patterns — unchanged

Current mechanism retained: ATR stop (intra-bar) + nearest S/R crossing + ATR target.
They use `target`, `nearResistance`, `nearSupport` — all still in `OutcomeParams`.

---

## Files

| Action | File | Change |
|--------|------|--------|
| **New** | `server/src/engine/pivots.ts` | `computePivots(h,l,c)` + `PivotLevels` type |
| Modified | `server/src/engine/outcomes.ts` | `target` optional, add `pivots?`, structural branch |
| Modified | `server/src/index.ts` | compute pivots per bar; skip ATR target & multiplier for structural; drop `STRUCTURAL_TARGET_MULTIPLIER` import |
| Modified | `server/src/constants.ts` | remove `STRUCTURAL_TARGET_MULTIPLIER` |

**Total: 1 new, 3 modified.** No frontend/type/API changes — `PatternSection` already
renders `projected_target` as `"—"` when null.

---

## Dead code removed

| Location | Removal |
|----------|---------|
| `constants.ts` | `STRUCTURAL_TARGET_MULTIPLIER` export |
| `index.ts` | import of `STRUCTURAL_TARGET_MULTIPLIER`; the `hasStructural ? 2.0 : 1.5` multiplier calc; `projectedTarget` for structural bars (set to null) |
| `outcomes.ts` | structural branch no longer consumes `target`/`nearResistance`/`nearSupport` (still used by candlestick path, so they stay in the interface) |
| `types.ts` | no change |

---

## API behavior

- `PatternRow.projected_target` stays in the response; it is `null` for structural
  patterns (renders `"—"` in the UI) and the ATR-based value for candlestick patterns.
- Outcome states, expiry (10 bars), pending, and forward-return computation unchanged.

## Verification

- `cd server && npx tsc --noEmit`
- `curl "http://localhost:8000/api/analyze?symbol=TCS&years=2&timeframe=daily"`
  — confirm `pattern_history` rows for structural patterns have `projected_target: null`
  but valid `outcome` values; candlestick rows retain targets.
- Spot-check a symbol with recent structural patterns.