import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateOutcome } from "./outcomes.js";

const MAX = 10;

test("up signal: reversed on ATR stop before target", () => {
  const res = evaluateOutcome({
    entry: 100, direction: "up", atr: 5, target: 110,
    nearResistance: 108, nearSupport: 95,
    forward: [{ high: 102, low: 94, close: 95 }, { high: 104, low: 96, close: 100 }],
    maxBars: MAX,
  });
  assert.equal(res.outcome, "reversed");
  assert.equal(res.forward_return_pct, -5);
});

test("up signal: hit on convincing resistance close-break before target", () => {
  const res = evaluateOutcome({
    entry: 100, direction: "up", atr: 5, target: 110,
    nearResistance: 108, nearSupport: 95,
    forward: [{ high: 109, low: 100, close: 109 }],
    maxBars: MAX,
  });
  assert.equal(res.outcome, "hit");
});

test("up signal: hit on target reach when no nearby levels", () => {
  const res = evaluateOutcome({
    entry: 100, direction: "up", atr: 5, target: 110,
    nearResistance: null, nearSupport: null,
    forward: [{ high: 111, low: 99, close: 110 }],
    maxBars: MAX,
  });
  assert.equal(res.outcome, "hit");
});

test("up signal: reversed on support close-break (trend reversal)", () => {
  const res = evaluateOutcome({
    entry: 100, direction: "up", atr: 5, target: 110,
    nearResistance: 108, nearSupport: 97,
    forward: [{ high: 103, low: 99, close: 96 }],
    maxBars: MAX,
  });
  assert.equal(res.outcome, "reversed");
});

test("down signal: hit on support close-break", () => {
  const res = evaluateOutcome({
    entry: 100, direction: "down", atr: 5, target: 90,
    nearResistance: 105, nearSupport: 95,
    forward: [{ high: 101, low: 94, close: 94 }],
    maxBars: MAX,
  });
  assert.equal(res.outcome, "hit");
});

test("down signal: reversed on resistance close-break", () => {
  const res = evaluateOutcome({
    entry: 100, direction: "down", atr: 5, target: 90,
    nearResistance: 105, nearSupport: 95,
    forward: [{ high: 106, low: 100, close: 106 }],
    maxBars: MAX,
  });
  assert.equal(res.outcome, "reversed");
});

test("expired when window fully elapsed with no event", () => {
  const forward = Array.from({ length: MAX }, (_, i) => ({ high: 103, low: 98, close: 102 + i * 0.1 }));
  const res = evaluateOutcome({
    entry: 100, direction: "up", atr: 5, target: 110,
    nearResistance: 115, nearSupport: 90,
    forward, maxBars: MAX,
  });
  assert.equal(res.outcome, "expired");
});

test("pending when fewer bars than maxBars with no event", () => {
  const forward = Array.from({ length: 3 }, (_, i) => ({ high: 103, low: 98, close: 102 + i * 0.1 }));
  const res = evaluateOutcome({
    entry: 100, direction: "up", atr: 5, target: 110,
    nearResistance: 115, nearSupport: 90,
    forward, maxBars: MAX,
  });
  assert.equal(res.outcome, "pending");
});

test("reversal checked before confirmation within the same bar", () => {
  const res = evaluateOutcome({
    entry: 100, direction: "up", atr: 5, target: 110,
    nearResistance: 103, nearSupport: 90,
    forward: [{ high: 104, low: 94, close: 104 }],
    maxBars: MAX,
  });
  assert.equal(res.outcome, "reversed");
});

test("empty forward is pending with null return", () => {
  const res = evaluateOutcome({
    entry: 100, direction: "up", atr: 5, target: 110,
    nearResistance: null, nearSupport: null, forward: [], maxBars: MAX,
  });
  assert.equal(res.outcome, "pending");
  assert.equal(res.forward_return_pct, null);
});
