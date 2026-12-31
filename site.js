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
  // A shared link carries the plan after the # sign. Browsers never send that part to a server.
  // Income and rent are never part of it.
  const toLink = p => "#" + new URLSearchParams({ aid: p.aid, first: p.target, homes: p.homes, fall: p.response, pay: p.wages });
  function fromLink(hash) {
    const q = new URLSearchParams(String(hash || "").replace(/^#/, ""));
    if (!["aid", "homes", "pay"].some(k => q.has(k))) return null;
    const n = k => q.get(k) ? Number(q.get(k)) : NaN;
    return clean({ aid: n("aid"), target: q.get("first"), homes: n("homes"), response: n("fall"), wages: n("pay") });
  }

  function load() {
    const linked = !node && fromLink(location.hash);
    if (linked) {
      // Once saved, tidy the address so a later change and reload don't bring the old plan back.
      if (save(linked)) try { history.replaceState(null, "", location.pathname + location.search); } catch {}
      return { plan: linked, bill: "", linked: true };
    }
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      return { plan: clean(s && s.plan), bill: s && typeof s.bill === "string" ? s.bill : "" };
    } catch { return { plan: { ...NONE }, bill: "" }; }
  }
  function save(plan, bill = "") {
    try { localStorage.setItem(KEY, JSON.stringify({ plan, bill })); return true; } catch {}
    // Storage is blocked, so carry the plan in the links between pages instead.
    if (!node) {
      document.querySelectorAll('a[href]').forEach(a => {
        const page = a.getAttribute("href").match(/^([\w-]+\.html)(#aid=.*)?$/);
        if (page) a.setAttribute("href", page[1] + toLink(plan));
      });
      try { history.replaceState(null, "", toLink(plan)); } catch {}
    }
    return false;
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

  // The plan in a few words, such as "Aid for 50,000 households, lowest incomes first".
  function describe(p) {
    const parts = [];
    if (p.aid) parts.push(`aid for ${num(run(p).aided)} households, ${p.target === "closest" ? "smallest gaps" : "lowest incomes"} first`);
    if (p.homes) parts.push(`${p.homes}% more homes`);
    if (p.wages) parts.push(`${p.wages}% higher pay for lower earners`);
    const s = parts.join("; ");
    return s ? s[0].toUpperCase() + s.slice(1) : "";
  }

  return { NONE, LIMITS, PRESETS, counties, model, clean, load, save, toLink, fromLink, describe, run, base, same, reach, num, about, share, money };
})();
if (typeof module !== "undefined") module.exports = Site;
else if (!document.body.classList.contains("home") && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  // Sections below the first screen fade in once as they arrive.
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.replace("wait", "came"); seen.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".block,.level,.facts>section").forEach(el => {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("wait"); seen.observe(el); }
  });
}
