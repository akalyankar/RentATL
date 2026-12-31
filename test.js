// Run with: node test.js
const assert = require("node:assert");
const C = require("./data.js"), M = require("./model.js");
const H = M.buildHouseholds(C);
const none = { aid: 0, target: "lowest", homes: 0, response: 0.5, wages: 0 };
const run = p => M.simulate(H, C, { ...none, ...p });
const base = run({});
const pct = (a, b) => (100 * a / b).toFixed(1);

console.log(`Renter households: ${Math.round(base.renters).toLocaleString()}`);
console.log(`Over 30%: ${pct(base.over, base.renters)}%  Over 50%: ${pct(base.severe, base.renters)}%`);
C.forEach((c, i) => console.log(c.name.padEnd(9), "model", pct(base.byCounty[i].over, base.byCounty[i].renters), " census", (c.census * 100).toFixed(0)));

assert(Math.abs(base.over / base.renters - 0.54) < 0.03, "baseline should sit near the metro figure");
C.forEach((c, i) => assert(Math.abs(base.byCounty[i].over / base.byCounty[i].renters - c.census) < 0.12, c.name));
assert(run({ aid: 50000 }).over < base.over);
assert(run({ homes: 10 }).over < base.over);
assert(run({ wages: 20 }).over < base.over);
assert(run({ homes: 10, response: 1 }).over < run({ homes: 10, response: 0.1 }).over);
assert.strictEqual(Math.round(run({ aid: 30000 }).aided), 30000);
assert(Math.abs(base.over - run({ aid: 30000 }).over - 30000) < 1, "each aided household leaves the count");
assert(run({ aid: 50000, target: "closest" }).aidCost < run({ aid: 50000 }).aidCost);
assert(run({ aid: 9e6 }).aided < 9e6, "aid stops when nobody is left to help");
assert.strictEqual(base.rentSaved, 0);
assert(Math.abs(run({ homes: 10 }).rentSaved / H.reduce((s, h) => s + h.rent * 12 * h.weight, 0) - 0.05) < 1e-9, "10% more homes at 0.5 cuts total rent 5%");
for (const p of [{ aid: 50000 }, { aid: 50000, target: "closest" }, { homes: 5 }, { homes: 15, response: 1 }, { wages: 10 }, { aid: 25000, homes: 5, wages: 5 }]) {
  const r = run(p);
  console.log(JSON.stringify(p), "over", pct(r.over, r.renters), "severe", pct(r.severe, r.renters), "aid $M", Math.round(r.aidCost / 1e6), "pay $M", Math.round(r.payCost / 1e6));
}
// Bills may only move the model's own sliders, within the sliders' limits.
const BILLS = require("./bills.js"), limits = { aid: 320000, homes: 15, wages: 30 };
for (const b of BILLS) {
  for (const k in b.plan) assert(b.plan[k] > 0 && b.plan[k] <= limits[k], `${b.id}: ${k}`);
  assert(b.bill && b.status && b.does && b.test && b.url.startsWith("https://"), b.id);
  const r = run(b.plan);
  if (b.unmodeled) assert.strictEqual(r.over, base.over); else assert(r.over < base.over, b.id);
  console.log(b.id.padEnd(11), "over", pct(r.over, r.renters));
}
assert(run({ aid: limits.aid }).aided < limits.aid, "the aid slider can reach every eligible household");
console.log("All checks passed.");
