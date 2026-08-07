import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInsights } from "./insights.js";
import { Fundamentals } from "../types.js";

const FUND: Fundamentals = { pe_ttm: 17.13, pb: 7.99, roe: 45.89, roce: 55.21, ttm_pat: 49454 };

const LATEST = {
  rsi_14: 62,
  macd_hist: 2.1,
  sma_200: 3200,
  close: 4150,
  vol_ratio_20: 1.4,
};

test("TCS-like stock: valuation mixed, quality strong", () => {
  const { insights, summaries } = buildInsights(LATEST, FUND);
  const byKey = Object.fromEntries(insights.map((i) => [i.key, i]));
  assert.equal(byKey.pe_ttm.pass, true);
  assert.equal(byKey.pb.pass, false);
  assert.equal(byKey.roe.pass, true);
  assert.equal(byKey.roce.pass, true);
  assert.equal(byKey.ttm_pat.pass, true);
  assert.equal(byKey.rsi_14.pass, true);
  assert.equal(byKey.macd_hist.pass, true);
  assert.equal(byKey.close.pass, true);
  assert.equal(byKey.vol_ratio_20.pass, false);

  const valuation = summaries.find((s) => s.group === "valuation")!;
  assert.match(valuation.takeaway, /Cheap on P\/E \(17\.13\)/);
  assert.match(valuation.takeaway, /pricey on P\/B \(7\.99\)/);
  const quality = summaries.find((s) => s.group === "quality")!;
  assert.equal(quality.passed, 3);
  const momentum = summaries.find((s) => s.group === "momentum")!;
  assert.equal(momentum.passed, 3);
  const volume = summaries.find((s) => s.group === "volume")!;
  assert.match(volume.takeaway, /quiet volume \(1\.4\u00d7\)/i);});

test("null fundamentals produce no-data takeaways", () => {
  const { insights, summaries } = buildInsights(LATEST, null);
  assert.ok(insights.filter((i) => i.group === "valuation").every((i) => i.value === null && i.pass === false));
  const valuation = summaries.find((s) => s.group === "valuation")!;
  assert.equal(valuation.takeaway, "No data for valuation.");
  const quality = summaries.find((s) => s.group === "quality")!;
  assert.equal(quality.takeaway, "No data for quality.");
});

test("missing value on a technical check fails with no-data phrase", () => {
  const { insights } = buildInsights({ close: 100 }, FUND);
  const rsi = insights.find((i) => i.key === "rsi_14")!;
  assert.equal(rsi.value, null);
  assert.equal(rsi.pass, false);
  assert.equal(rsi.phrase, "no data");
});
