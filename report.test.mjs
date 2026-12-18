import test from "node:test";
import assert from "node:assert/strict";
import input from "./service-usage.json" with { type: "json" };
import { clean, report, totals } from "./usage.mjs";
const { rows, notes } = clean(input);
const all = [...new Set(rows.map((r) => r.date))].sort();
const view = (first, last, ...args) =>
  report(rows, all, all[first - 1], all[last - 1], ...args);
test("snapshot totals and daily series reconcile", () => {
  const m = view(1, 30);
  assert.equal(m.groups.length, 8);
  assert.equal(m.total.errors, 167518);
  assert.equal(m.total.cost, 16713.25);
  assert.equal(m.total.rate.toFixed(3), "0.379");
  assert.equal(
    m.daily.reduce((a, r) => a + r.requests, 0),
    44229319,
  );
  for (const d of m.daily) {
    const day = rows.filter((r) => r.date === d.date);
    assert.equal(
      d.rate,
      (100 * day.reduce((a, r) => a + r.errors, 0)) / d.requests,
    );
    assert.equal(d.cost, totals(day).cost);
  }
});
test("first payment retained on duplicate and conflict dates", () => {
  for (const day of [12, 19]) {
    const m = view(day, day, "payments-api");
    assert.equal(m.count, 1);
    assert.equal(
      m.total.requests,
      input.find((r) => r.date === all[day - 1] && r.service === "payments-api")
        .requests,
    );
  }
  assert.ok(notes.some((n) => n.includes("conflicting")));
  assert.ok(notes.some((n) => n.includes("duplicate")));
});
test("unknown price retains traffic and a missing day stays a gap", () => {
  const s = view(9, 9, "search", " AP-SOUTHEAST ");
  assert.equal(s.daily[0].cost, null);
  assert.ok(s.total.requests > 0);
  assert.equal(s.groups[0].trend, null);
  assert.equal(view(19, 19, "web-gateway").daily[0].requests, null);
  assert.equal(view(1, 30, "ledger", "search").count, 0);
});
test("presets distinguish absent and incomplete history from valid comparisons", () => {
  for (const n of [7, 14, 30]) assert.equal(view(31 - n, 30).dates.length, n);
  assert.equal(view(1, 30).hasHistory, false);
  assert.equal(view(24, 30).hasHistory, true);
  assert.equal(view(24, 30).previous, null);
  const s = view(24, 30, "search");
  assert.deepEqual(s.previous, view(17, 23, "search").total);
  assert.equal(
    view(1, 30, "search").groups[0].delta,
    s.total.rate - s.previous.rate,
  );
});
