// Shared by every page: the plan, where it is saved, the 100 houses, and number formats.
// No results are typed in here. They all come from model.js.
// The site covers one issue, rental aid. A plan is how many households get aid, and who goes first.
const Site = (() => {
  const node = typeof module !== "undefined";
  const counties = node ? require("./data.js") : COUNTIES;
  const model = node ? require("./model.js") : Model;
  const KEY = "rentatl-plan", MAX = 320000;
  const START = { aid: 50000, target: "lowest" };

  // Anything read back from storage or a link is checked before it reaches the model.
  function clean(p) {
    const out = { ...START };
    if (!p || typeof p !== "object") return out;
    if (Number.isFinite(p.aid)) out.aid = Math.max(0, Math.min(MAX, p.aid));
    if (p.target === "closest") out.target = "closest";
    return out;
  }

  // A shared link carries the plan after the # sign. Browsers never send that part to a server.
  // Income and rent are never part of it.
  const toLink = p => "#" + new URLSearchParams({ aid: p.aid, first: p.target });
  function fromLink(hash) {
    const q = new URLSearchParams(String(hash || "").replace(/^#/, ""));
    return q.has("aid") ? clean({ aid: q.get("aid") ? Number(q.get("aid")) : NaN, target: q.get("first") }) : null;
  }
  function load() {
    const linked = !node && fromLink(location.hash);
    if (linked) {
      // Once saved, tidy the address so a later change and reload don't bring the old plan back.
      if (save(linked)) try { history.replaceState(null, "", location.pathname + location.search); } catch {}
      return { plan: linked, linked: true };
    }
    try { return { plan: clean(JSON.parse(localStorage.getItem(KEY))?.plan) }; } catch { return { plan: clean() }; }
  }
  function save(plan) {
    try { localStorage.setItem(KEY, JSON.stringify({ plan })); return true; } catch {}
    // Storage is blocked, so carry the plan in the links between pages instead.
    if (!node) {
      document.querySelectorAll("a[href]").forEach(a => {
        const page = a.getAttribute("href").match(/^([\w-]+\.html)(#aid=.*)?$/);
        if (page) a.setAttribute("href", page[1] + toLink(plan));
      });
      try { history.replaceState(null, "", toLink(plan)); } catch {}
    }
    return false;
  }

  // The model can also test new homes and higher pay. This site leaves both at zero.
  const households = model.buildHouseholds(counties);
  const run = p => model.simulate(households, counties, { target: "lowest", homes: 0, response: 0.5, wages: 0, ...p });
  const base = run({ aid: 0 });

  // The most households one kind of aid can reach for a given yearly cost.
  function reach(target, cost) {
    let low = 0, high = MAX;
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2;
      if (run({ aid: mid, target }).aidCost <= cost) low = mid; else high = mid;
    }
    return low;
  }

  const num = n => Math.round(n).toLocaleString("en-US");
  const about = n => num(Math.round(n / 100) * 100);
  const inHundred = (part, whole) => Math.round(100 * part / whole);
  const money = n => n >= 999.5e6 ? `$${(n / 1e9).toFixed(1)} billion` : n >= 5e5 ? `$${num(n / 1e6)} million` : n > 0 ? "under $1 million" : "$0";

  // 100 houses: red ones first, then blue, then gray. So a blue house in a red one's place means it was helped.
  function houses(el, r) {
    if (!el.firstChild) {
      el.setAttribute("viewBox", "0 0 592 138");
      el.setAttribute("role", "img");
      el.innerHTML = Array.from({ length: 100 }, (_, i) => `<path d="M${(i % 20) * 30 + 11} ${Math.floor(i / 20) * 28 + 1}l11 9v12a2 2 0 0 1-2 2h-18a2 2 0 0 1-2-2v-12z"/>`).join("");
    }
    const half = inHundred(r.severe, r.renters), aided = inHundred(r.aided, r.renters);
    [...el.children].forEach((p, i) => p.setAttribute("class", i < half ? "h" : i < half + aided ? "a" : ""));
    el.setAttribute("aria-label", `Of every 100 renter households, ${half} pay more than half their income on rent and ${aided} get aid.`);
  }

  return { START, MAX, counties, model, clean, load, save, toLink, fromLink, run, base, reach, num, about, inHundred, money, houses };
})();
if (typeof module !== "undefined") module.exports = Site;
else if (!document.body.classList.contains("home") && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  // Sections below the first screen fade in once as they arrive.
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.replace("wait", "came"); seen.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".level,.block,.facts section").forEach(el => {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("wait"); seen.observe(el); }
  });
}
