{
  const $ = id => document.getElementById(id);
  const households = Model.buildHouseholds(COUNTIES);
  const NONE = { aid: 0, target: "lowest", homes: 0, response: 0.5, wages: 0 };
  const PRESETS = {
    none: NONE,
    aid: { ...NONE, aid: 60000 },
    build: { ...NONE, homes: 10 },
    mix: { ...NONE, aid: 25000, homes: 5, wages: 5 }
  };
  const base = Model.simulate(households, COUNTIES, NONE);
  const KEY = "atl-rent-check";
  let plan = { ...NONE }, bill = null, view = "plan", mine = { inc: 42000, rent: 1650 }, picked = 7;

  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) mine = { ...mine, ...s.mine };
  } catch {}

  const num = n => Math.round(n).toLocaleString("en-US");
  const pct = t => Math.round(100 * t.over / t.renters);
  const about = n => num(Math.round(n / 100) * 100);
  const money = n => n >= 1e9 ? `$${(n / 1e9).toFixed(1)} billion` : n >= 1e6 ? `$${num(n / 1e6)} million` : "$0";
  const short = n => n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${num(n / 1e6)}M` : "$0";

  // Fixed scale, so colors mean the same thing for every policy:
  // green at 20% or less, yellow at 40%, red at 60% or more.
  const RAMP = [[20, [26, 135, 84]], [40, [250, 214, 90]], [60, [176, 18, 42]]];
  const color = p => {
    const v = Math.max(20, Math.min(60, p)), k = v <= 40 ? 0 : 1, [x, a] = RAMP[k], b = RAMP[k + 1][1], t = (v - x) / 20;
    return a.map((n, i) => Math.round(n + (b[i] - n) * t));
  };
  const shade = p => `rgb(${color(p).join(" ")})`;
  // Black or white text, whichever stands out more.
  const inkOn = p => {
    const [r, g, b] = color(p).map(n => (n /= 255) <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
    return .2126 * r + .7152 * g + .0722 * b > .18 ? "#141111" : "#fff";
  };
  $("ramp").style.background = `linear-gradient(90deg,${[20, 30, 40, 50, 60].map(shade).join()})`;

  // Count numbers up or down instead of jumping.
  const still = matchMedia("(prefers-reduced-motion: reduce)"), shown = new WeakMap();
  function count(el, to, show, paint = n => { el.textContent = show(n); }) {
    const old = shown.get(el), from = old ? old.at : to;
    if (old) cancelAnimationFrame(old.frame);
    const s = { at: from, frame: 0 };
    shown.set(el, s);
    if (from === to || still.matches || document.hidden) { s.at = to; paint(to); return; }
    const start = performance.now();
    const step = now => {
      const t = Math.max(0, Math.min(1, (now - start) / 700));
      s.at = t === 1 ? to : from + (to - from) * (1 - (1 - t) ** 3);
      paint(s.at);
      if (t < 1) s.frame = requestAnimationFrame(step);
    };
    s.frame = requestAnimationFrame(step);
  }

  $("map").innerHTML = COUNTIES.map((c, i) =>
    `<g data-i="${i}" tabindex="0" role="button"><path d="${c.d}"/><text x="${c.x}" y="${c.y}">${c.name}</text><text class="n" x="${c.x}" y="${c.y + 24}"></text></g>`).join("");
  const shapes = [...$("map").children];
  $("bars").innerHTML = COUNTIES.map(c => `<div class="row"><span>${c.name}</span><i><u></u></i><span></span></div>`).join("");
  const bars = [...$("bars").children];
  $("bills").innerHTML = `<button type="button" data-bill=""><small>Start here</small>Today, no new policy</button>` +
    BILLS.map(b => `<button type="button" data-bill="${b.id}"><small>${b.topic}</small>${b.name}</button>`).join("");

  const samePlan = p => Object.keys(NONE).every(k => p[k] === plan[k]);
  function drawBill() {
    const today = !bill && samePlan(NONE);
    document.querySelectorAll("[data-bill]").forEach(b =>
      b.setAttribute("aria-pressed", bill ? b.dataset.bill === bill.id : today && !b.dataset.bill));
    $("bill-info").innerHTML = bill
      ? `<div><h3>${bill.bill}</h3><p>${bill.where}. ${bill.status} <a href="${bill.url}">Source</a></p></div>
         <div><h3>What it does</h3><p>${bill.does}</p></div>
         <div><h3>What we test</h3><p>${bill.test}</p>${samePlan({ ...NONE, ...bill.plan }) ? "" : "<p><b>You changed the sliders,</b> so the results now show your version.</p>"}</div>`
      : `<div><p>${today ? "The map shows today. Pick a bill to see the counties change." : "You are testing your own plan."}</p></div>`;
  }

  function setInputs() {
    for (const k of ["aid", "homes", "response", "wages"]) $(k).value = plan[k];
    $(plan.target === "closest" ? "t-close" : "t-low").checked = true;
  }

  function sentence(r) {
    const parts = [];
    if (plan.aid) parts.push(`rental aid for ${num(r.aided)} households (${plan.target === "closest" ? "smallest gaps" : "lowest incomes"} first)`);
    if (plan.homes) parts.push(`${plan.homes}% more homes, about ${about(r.homes)}`);
    if (plan.wages) parts.push(`${plan.wages}% higher pay for lower earners`);
    if (!parts.length && bill?.unmodeled) return `${bill.bill} would let cities and counties regulate rent. RentATL can't estimate the effect.`;
    if (!parts.length) return `With no new policy, ${pct(base)} of 100 renter households in metro Atlanta pay too much.`;
    return `${bill ? `Testing an idea from ${bill.bill}, with example settings` : "My plan"}: ${parts.join("; ")}. Estimated result: renter households paying over 30% of income ${pct(r) < pct(base) ? `go from ${pct(base)} to ${pct(r)} in 100` : `stay near ${pct(base)} in 100, with about ${about(Math.max(0, base.over - r.over))} fewer`}, for ${money(r.aidCost)} a year in public aid.`;
  }

  function draw() {
    const r = Model.simulate(households, COUNTIES, plan);
    const helped = Math.max(0, base.over - r.over), drop = pct(base) - pct(r);
    drawBill();
    count($("now"), pct(r), n => Math.round(n));
    $("delta").textContent = bill?.unmodeled && samePlan(NONE) ? "not estimated for this bill" : drop > 0 ? `down from ${pct(base)} today` : helped > 50 ? "slightly fewer than today" : "same as today";
    count($("helped"), helped, about);
    count($("cost"), r.aidCost, short);

    $("aid-v").textContent = r.aided < plan.aid - 1 ? `${about(r.aided)} households, everyone eligible` : `${num(plan.aid)} households`;
    $("homes-v").textContent = plan.homes ? `${plan.homes}%, about ${about(r.homes)}` : "None";
    $("wages-v").textContent = plan.wages ? `${plan.wages}%` : "No change";
    $("paycost").textContent = plan.wages ? `Employers would pay about ${money(r.payCost)} more a year. That is not in the public cost.` : "";

    const seen = view === "today" ? base : r;
    document.querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === view));
    shapes.forEach((g, i) => {
      const p = pct(seen.byCounty[i]);
      g.classList.toggle("on", i === picked);
      g.setAttribute("aria-pressed", i === picked);
      g.setAttribute("aria-label", `${COUNTIES[i].name}: ${p}% of renters pay over 30%`);
      // Color follows the moving number, so red passes through yellow on its way to green.
      count(g.children[2], p, null, n => {
        g.children[0].style.fill = shade(n);
        g.children[1].style.fill = g.children[2].style.fill = inkOn(n);
        g.children[2].textContent = `${Math.round(n)}%`;
      });
    });

    const c = COUNTIES[picked], b = base.byCounty[picked], n = r.byCounty[picked];
    $("detail").innerHTML = `<b>${c.name} County:</b> median rent is $${num(c.rent)} a month. About ${about(n.over)} of ${about(n.renters)} renter households pay over 30% with this policy, compared with ${about(b.over)} today.`;

    // Rows keep their elements and only change order, so the bars can animate.
    COUNTIES.map((c, i) => ({ i, was: pct(base.byCounty[i]), is: pct(r.byCounty[i]), drop: base.byCounty[i].over / base.byCounty[i].renters - r.byCounty[i].over / r.byCounty[i].renters }))
      .sort((a, b) => b.drop - a.drop || b.was - a.was)
      .forEach((x, place) => {
        const [, track, label] = bars[x.i].children;
        bars[x.i].style.order = place;
        track.style.width = `${x.was / .7}%`;
        track.firstChild.style.width = `${100 * x.is / x.was}%`;
        track.firstChild.style.background = shade(x.is);
        label.textContent = `${x.was}% to ${x.is}%`;
      });

    drawPeople(r);
    drawAsk(r);
    $("summary").textContent = sentence(r);
    document.querySelectorAll("[data-p]").forEach(b =>
      b.setAttribute("aria-pressed", Object.keys(NONE).every(k => PRESETS[b.dataset.p][k] === plan[k])));
    drawMine();
    try { localStorage.setItem(KEY, JSON.stringify({ mine })); } catch {}
  }

  function drawPeople(r) {
    const all = COUNTIES.reduce((s, c) => s + c.households, 0);
    const severe = Math.max(0, base.severe - r.severe), rows = [
      ["Renters in the deepest trouble", severe > 50 ? `${about(severe)} fewer` : "No change", `households paying over half their income on rent. ${about(r.severe)} would still pay that much.`],
      ["All renters", r.rentSaved ? `${money(r.rentSaved)} saved` : "No change", r.rentSaved ? "from lower rents. Renters could spend it on food, savings or local businesses." : "in market rents. Building more homes is what lowers them here."],
      ["Landlords", r.rentSaved ? `${money(r.rentSaved)} less` : "No change", r.rentSaved ? "in rent collected on today's rentals. Owners of new buildings would gain new tenants." : "in rent collected. Aid pays landlords what tenants can't."],
      ["Employers", r.payCost ? `${money(r.payCost)} more` : "No change", r.payCost ? "in pay. Some may raise prices or hire less, which is not counted." : "in pay."],
      ["Taxpayers", r.aidCost ? `${money(r.aidCost)} more` : "No change", r.aidCost ? `in aid. That equals $${num(r.aidCost / all)} for every household in the 11 counties, though federal taxes could cover part of it.` : "in rental aid spending."],
      ["Homeowners and neighborhoods", "Not estimated", plan.homes ? `About ${about(r.homes)} new homes could change home values, traffic and school enrollment.` : "This plan adds no homes."]
    ];
    $("people").innerHTML = rows.map(([who, what, why]) => `<div><dt>${who}</dt><dd><b>${what}</b>${why}</dd></div>`).join("");
  }

  // Offices with the power to act on each slider. Neutral questions, for or against.
  function drawAsk(r) {
    const asks = [];
    if (plan.aid) asks.push(["Your members of Congress", "https://www.house.gov/representatives/find-your-representative", `What would it take to fund rental aid for ${num(r.aided)} more metro Atlanta households, and who should get it first?`]);
    if (plan.homes) asks.push(["Your city or county council", "", `What do our zoning rules allow on residential land now, and how would ${plan.homes}% more homes affect schools, roads and rents?`]);
    if (plan.wages) asks.push(["Your Georgia legislators", "https://www.legis.ga.gov/", "Should the state raise its minimum wage or let cities set their own, and what would that do to jobs?"]);
    if (bill?.unmodeled) asks.push(["Your Georgia legislators", "https://www.legis.ga.gov/", "Should cities and counties be allowed to limit rent, and how might that affect renters, landlords and new building?"]);
    if (!asks.length) asks.push(["Any of your elected officials", "https://www.usa.gov/elected-officials", `About ${pct(base)} in 100 metro renter households pay over 30% of income on rent. Is that a problem government should act on, and how?`]);
    $("ask").innerHTML = asks.map(([who, url, q]) => `<li><b>${url ? `<a href="${url}">${who}</a>` : who}</b>${q}</li>`).join("");
  }

  function drawMine() {
    const { inc, rent } = mine;
    if (!(inc > 0) || !(rent > 0)) { $("mine").innerHTML = "<p>Enter an income and a rent above zero.</p>"; $("compare").innerHTML = ""; return; }
    const was = 1200 * rent / inc, newInc = Model.raisedIncome(inc, plan.wages), newRent = Model.newRent(rent, plan.homes, plan.response);
    const is = 1200 * newRent / newInc, gap = newRent - newInc * Model.LINE / 12;
    let msg = `It is ${Math.round(was)}% today. `;
    if (gap <= 0) msg += "That is within the 30% guideline.";
    else {
      msg += `That is $${num(gap)} a month over the 30% guideline. `;
      msg += newInc > Model.AID_INCOME_CAP ? "This income is too high for aid in the simulator."
        : plan.aid ? "Aid would cover the gap if this household got a slot." : "Your plan has no rental aid to cover it.";
    }
    $("mine").innerHTML = `<b>${Math.round(is)}% of income goes to rent under your plan</b><p>${msg}</p>`;
    const names = { none: "Today", aid: "Aid first", build: "Build first", mix: "A mix" };
    $("compare").innerHTML = Object.entries(PRESETS).map(([k, p]) => {
      const i = Model.raisedIncome(inc, p.wages), m = Model.newRent(rent, p.homes, p.response);
      const share = 1200 * m / i, canAid = p.aid && share > 30 && i <= Model.AID_INCOME_CAP;
      return `<p class="cmp"><span>${names[k]}</span><b>${Math.round(share)}%</b><span>${canAid ? "30% if picked for aid" : "of income on rent"}</span></p>`;
    }).join("");
  }

  $("plan").addEventListener("submit", e => e.preventDefault());
  $("plan").addEventListener("input", e => {
    const t = e.target;
    if (t.name === "target") plan.target = t.value; else plan[t.id] = +t.value;
    view = "plan";
    draw();
  });
  $("plan").addEventListener("click", e => {
    const p = e.target.dataset.p;
    if (p) { plan = { ...PRESETS[p] }; bill = null; view = "plan"; setInputs(); draw(); }
  });
  $("bills").addEventListener("click", e => {
    const b = e.target.closest("[data-bill]");
    if (!b) return;
    bill = BILLS.find(x => x.id === b.dataset.bill) || null;
    plan = { ...NONE, ...bill?.plan };
    view = "plan";
    setInputs();
    draw();
  });
  document.querySelector(".view").addEventListener("click", e => {
    if (e.target.dataset.view) { view = e.target.dataset.view; draw(); }
  });
  const pick = e => { const g = e.target.closest("[data-i]"); if (g) { picked = +g.dataset.i; draw(); } };
  $("map").addEventListener("click", pick);
  $("map").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(e); } });
  for (const k of ["inc", "rent"]) {
    $(k).value = mine[k];
    $(k).addEventListener("input", () => { mine[k] = +$(k).value; draw(); });
  }
  $("copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("summary").textContent); $("copy").textContent = "Copied"; }
    catch { $("copy").textContent = "Select the text above to copy"; }
    setTimeout(() => { $("copy").textContent = "Copy my plan"; }, 2000);
  });

  setInputs();
  draw();
}
