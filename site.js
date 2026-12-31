// Shared by every page: the plan, where it is saved, and how numbers are written.
// No results are typed in here. They all come from model.js.
const Site = (() => {
  const node = typeof module !== "undefined";
  const counties = node ? require("./data.js") : COUNTIES;
  const model = node ? require("./model.js") : Model;
  const KEY = "rentatl-plan";

  const NONE = { aid: 0, target: "lowest", homes: 0, response: 0.5, wages: 0 };
  const LIMITS = { aid: 320000, homes: 15, wages: 30 };
  const RESPONSES = [0.1, 0.5, 1];
  const PRESETS = {
    none: { name: "Do nothing", plan: NONE },
    aid: { name: "Aid first", plan: { ...NONE, aid: 50000 } },
    build: { name: "Build first", plan: { ...NONE, homes: 10 } },
    mix: { name: "A mix", plan: { ...NONE, aid: 25000, homes: 5, wages: 5 } }
  };

  // Anything read back from storage is checked before it reaches the model.
  function clean(p) {
    const out = { ...NONE };
    if (!p || typeof p !== "object") return out;
    for (const k in LIMITS) if (Number.isFinite(p[k])) out[k] = Math.max(0, Math.min(LIMITS[k], p[k]));
    if (p.target === "closest") out.target = "closest";
    if (RESPONSES.includes(p.response)) out.response = p.response;
    return out;
  }

  // Storage can be blocked. The page still works, it just forgets the plan.
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      return { plan: clean(s && s.plan), bill: s && typeof s.bill === "string" ? s.bill : "" };
    } catch { return { plan: { ...NONE }, bill: "" }; }
  }
  function save(plan, bill = "") {
    try { localStorage.setItem(KEY, JSON.stringify({ plan, bill })); return true; } catch { return false; }
  }

  const households = model.buildHouseholds(counties);
  const run = p => model.simulate(households, counties, { ...NONE, ...p });
  const base = run(NONE);
  const same = (a, b) => Object.keys(NONE).every(k => a[k] === b[k]);

  // The most households one kind of aid can reach for a given yearly cost.
  function reach(target, cost) {
    let low = 0, high = LIMITS.aid;
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2;
      if (run({ aid: mid, target }).aidCost <= cost) low = mid; else high = mid;
    }
    return low;
  }

  const num = n => Math.round(n).toLocaleString("en-US");
  const about = n => num(Math.round(n / 100) * 100);
  const share = (part, whole) => `${(100 * part / whole).toFixed(1)}%`;
  const money = (n, short) => n >= 999.5e6 ? `$${(n / 1e9).toFixed(1)}${short ? "B" : " billion"}`
    : n >= 5e5 ? `$${num(n / 1e6)}${short ? "M" : " million"}` : n > 0 ? "under $1 million" : "$0";

  return { NONE, LIMITS, PRESETS, counties, model, clean, load, save, run, base, same, reach, num, about, share, money };
})();
if (typeof module !== "undefined") module.exports = Site;
