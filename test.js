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
// The main idea: 50,000 slots lower the 30% share equally, but only "lowest incomes" lowers the 50% share.
const low = run({ aid: 50000 }), close = run({ aid: 50000, target: "closest" });
assert(Math.abs(low.over - close.over) < 1, "both plans lower the 30% count equally");
assert(low.severe < base.severe - 1000, "lowest incomes first lowers the 50% count");
assert(Math.abs(close.severe - base.severe) < 1, "smallest gaps first leaves the 50% count alone");
assert(low.aidCost > 2 * close.aidCost, "lowest incomes first costs much more");

// Every county sits close to the Census figure.
C.forEach((c, i) => assert(Math.abs(base.byCounty[i].over / base.byCounty[i].renters - c.census) < 0.04, c.name));

// data.js and counties.csv hold the same numbers.
const fs = require("node:fs"), path = require("node:path"), read = f => fs.readFileSync(path.join(__dirname, f), "utf8");
const csv = read("data/counties.csv").trim().split("\n").slice(1).map(l => l.split(","));
C.forEach((c, i) => assert.deepStrictEqual([c.fips, c.name, c.households, c.units, c.renterShare, c.rent, c.ratio, c.census],
  [csv[i][0], csv[i][1], ...csv[i].slice(2).map(Number)], c.name));

// The saved plan is checked before use, and example plans stay within the sliders.
const Site = require("./site.js");
assert.deepStrictEqual(Site.clean(null), Site.NONE);
assert.deepStrictEqual(Site.clean({ aid: 1e12, homes: -5, wages: "9", response: 7, target: "x" }), { ...Site.NONE, aid: Site.LIMITS.aid });
for (const k in Site.PRESETS) assert.deepStrictEqual(Site.clean(Site.PRESETS[k].plan), Site.PRESETS[k].plan);
assert(Site.reach("closest", low.aidCost) > 50000, "the same money reaches more of the smallest gaps");

// Every page has the same header, menu and footer, and no broken local links.
const pages = fs.readdirSync(__dirname).filter(f => f.endsWith(".html"));
const part = (h, tag) => h.match(new RegExp(`<${tag} class="(top|foot)">[\\s\\S]*?</${tag}>`))[0].replace(/ aria-current="page"/g, "");
const home = read("index.html");
for (const f of pages) {
  const h = read(f);
  assert.strictEqual(part(h, "header"), part(home, "header"), `${f}: header differs`);
  assert.strictEqual(part(h, "footer"), part(home, "footer"), `${f}: footer differs`);
  assert(!h.includes('href="brief.html"'), `${f}: the brief stays out of the menu until it has text`);
  for (const [, u] of h.matchAll(/(?:href|src)="([^"#:]+)(?:#[^"]*)?"/g)) assert(fs.existsSync(path.join(__dirname, u)), `${f}: broken link ${u}`);
}

// Bills may only move the model's own sliders, within the sliders' limits.
const BILLS = require("./bills.js"), limits = Site.LIMITS;
for (const b of BILLS) {
  for (const k in b.plan) assert(b.plan[k] > 0 && b.plan[k] <= limits[k], `${b.id}: ${k}`);
  assert(b.bill && b.status && b.does && b.test && b.url.startsWith("https://"), b.id);
  const r = run(b.plan);
  if (b.unmodeled) assert.strictEqual(r.over, base.over); else assert(r.over < base.over, b.id);
  console.log(b.id.padEnd(11), "over", pct(r.over, r.renters));
}
assert(run({ aid: limits.aid }).aided < limits.aid, "the aid slider can reach every eligible household");
console.log("All checks passed.");
