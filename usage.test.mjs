import test from "node:test";
import assert from "node:assert/strict";
import { clean, totals, change } from "./usage.mjs";
import input from "./service-usage.json" with { type: "json" };
test("snapshot keeps unique days and flags incomplete data", () => {
  const { rows, notes } = clean(input);
  assert.equal(rows.length, 239);
  assert.equal(notes.length, 6);
  assert.equal(rows.filter((r) => r.service === "payments-api").length, 30);
  assert.equal(rows.filter((r) => r.cost_usd === null).length, 1);
  assert.equal(rows.filter((r) => r.p95_ms === null).length, 2);
  assert.equal(totals(rows).requests, 44229319);
});
test("weighted rate and unknown spend", () => {
  const t = totals([
    { requests: 10, errors: 1 },
    { requests: 90, errors: 0 },
  ]);
  assert.equal(t.rate, 1);
  assert.equal(t.cost, null);
});
test("compare adjacent windows only with complete days", () => {
  const rows = [1, 2].map((date) => ({ date, requests: 100, errors: date }));
  assert.equal(change(rows, [1, 2]).delta, 1);
  assert.equal(change(rows, [1, 2, 3]), null);
});
