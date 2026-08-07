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
