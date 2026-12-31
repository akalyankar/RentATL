// The simulator page: reads the sliders, runs model.js, writes the results.
{
  const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)];
  const { counties, NONE, PRESETS, run, base, same, num, about, share, money } = Site;
  let { plan, bill, linked } = Site.load();
  let measure = "over", when = "plan", picked = 7, chosen = -1, speak;
  const LINE = { over: "30%", severe: "50%" }, TOP = 70;
  const frac = (t, k = measure) => 100 * t[k] / t.renters;
  const helpedBy = r => Math.max(0, base.over - r.over);

  $("county").innerHTML = counties.map((c, i) => `<option value="${i}">${c.name}</option>`).join("");
  $("bars").innerHTML = counties.map(c =>
    `<div class="row"><b>${c.name}</b><span class="track" aria-hidden="true"><i class="was"></i><i class="now"></i></span><span></span></div>`).join("");
  const bars = [...$("bars").children];

  /* The dot map */
  const dots = Dots.build(counties), map = Dots.create($("dots"), counties, dots);
  const baseStates = Dots.states(dots, base, Site.model);
  const byTurn = dots.map((_, i) => i).sort((a, b) => dots[a].turn - dots[b].turn);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let shown = baseStates.slice(), target = baseStates, frame = 0;
  const paint = () => map.draw({ shown, names: true, chosen: chosen < 0 ? undefined : chosen });
  // Dots change a few at a time, in a mixed order, until they match the model. Then drawing stops.
  function step() {
    frame = 0;
    const waiting = byTurn.filter(i => shown[i] !== target[i]);
    const batch = still.matches ? waiting.length : Math.max(24, Math.ceil(waiting.length / 9));
    for (const i of waiting.slice(0, batch)) shown[i] = target[i];
    paint();
    if (waiting.length > batch) frame = requestAnimationFrame(step);
  }
  const redraw = () => { if (!frame) frame = requestAnimationFrame(step); };
  new ResizeObserver(() => { if (map.measure()) paint(); }).observe($("dots"));
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { map.readColors(); paint(); });
  document.fonts?.ready.then(paint);

  // This county's dots from lowest to highest income, for the step buttons.
  const lineup = counties.map((_, c) => dots.map((_, i) => i).filter(i => dots[i].county === c)
    .sort((a, b) => base.after[dots[a].house].income - base.after[dots[b].house].income || a - b));
  function choose(i) { chosen = i; picked = dots[i].county; draw(); }
  function drawExample(r) {
    const d = dots[chosen], was = base.after[d.house], now = r.after[d.house];
    const aided = Dots.states([d], r, Site.model)[0] === Dots.AID;
    const share = h => Math.round(1200 * h.rent / h.income), money = n => `$${num(n)}`;
    $("county").value = picked;
    $("example").innerHTML = `<table class="check"><thead><tr><th scope="col">${counties[picked].name} County</th><th scope="col">Today</th><th scope="col">Your plan</th></tr></thead><tbody>
      <tr><th scope="row">Income a year</th><td>${money(was.income)}</td><td>${money(now.income)}</td></tr>
      <tr><th scope="row">Rent a month${aided ? ", before aid" : ""}</th><td>${money(was.rent)}</td><td>${money(now.rent)}</td></tr>
      <tr class="strong"><th scope="row">Share of income on rent</th><td>${share(was)}%</td><td>${aided ? "30%, with aid" : `${share(now)}%`}</td></tr></tbody></table>`;
    const line = lineup[picked], at = line.indexOf(chosen);
    all("[data-step]").forEach(b => { b.disabled = b.dataset.step === "-1" ? at === 0 : at === line.length - 1; });
  }

  function setInputs() {
    for (const k of ["aid", "homes", "wages"]) $(k).value = plan[k];
    for (const k of ["target", "response"]) all(`[name=${k}]`).forEach(x => { x.checked = x.value === String(plan[k]); });
  }

  // Rent's response to new homes is uncertain, so show both ends of it.
  function drawResults(r) {
    const low = plan.homes && run({ ...plan, response: 0.1 }), high = plan.homes && run({ ...plan, response: 1 });
    const span = (f, unit = "") => {
      const a = f(high), b = f(low);
      return a === b ? "" : `range ${unit === "%" ? `${a.slice(0, -1)} to ${b}` : `${a} to ${b}`}`;
    };
    const set = (k, value, sub) => { $(`r-${k}`).textContent = value; $(`s-${k}`).textContent = sub; };
    for (const k of ["over", "severe"]) {
      const v = share(r[k], r.renters), was = share(base[k], base.renters);
      set(k, v, plan.homes ? span(x => share(x[k], x.renters), "%") || `today ${was}` : v === was ? "same as today" : `today ${was}`);
    }
    set("helped", about(helpedBy(r)), plan.homes ? `range ${about(helpedBy(low))} to ${about(helpedBy(high))}` : "no longer over 30%");
    set("cost", money(r.aidCost, true), plan.homes && plan.aid ? span(x => money(x.aidCost, true)) || "rental aid only" : "rental aid only");
    $("range-note").innerHTML = plan.homes
      ? `<b>Research disagrees on this.</b> The share paying over 30% would be ${share(low.over, low.renters)} if rent falls 0.1% for each 1% more homes, and ${share(high.over, high.renters)} if it falls 1%.` : "";
    clearTimeout(speak);
    speak = setTimeout(() => {
      $("spoken").textContent = `Estimate: ${share(r.over, r.renters)} pay over 30% of income, ${share(r.severe, r.renters)} pay over 50%, ${about(helpedBy(r))} households helped, public cost ${money(r.aidCost)} a year.`;
    }, 700);
  }

  function drawBill() {
    const b = BILLS.find(x => x.id === bill), box = $("bill-note");
    box.hidden = !b && !linked;
    if (linked) box.innerHTML = "<p><b>This plan came from a shared link.</b> Move a slider to make it yours.</p>";
    if (b) box.innerHTML = `<p><b>Testing an idea from ${b.bill}.</b> ${b.test} We chose this setting. It does not score the bill.</p>${
      same(plan, { ...NONE, ...b.plan }) ? "" : "<p>You changed the sliders, so this is now your version.</p>"}<p><a href="who-decides.html#bills">See all bills</a></p>`;
  }

  function drawPlace(r) {
    const seen = when === "today" ? base : r, g = Dots.groups(seen);
    all("[data-when]").forEach(b => b.setAttribute("aria-pressed", b.dataset.when === when));
    target = when === "today" ? baseStates : Dots.states(dots, r, Site.model);
    redraw();
    $("legend").innerHTML = Dots.NAMES.map((n, i) => `<div><dt><i class="dot d${i}"></i>${n}</dt><dd>${about(g[i])}</dd></div>`).join("");
    drawExample(r);

    $("bars-title").textContent = `Over ${LINE[measure]} of income, county by county`;
    all("[data-measure]").forEach(b => b.setAttribute("aria-pressed", b.dataset.measure === measure));
    bars.forEach((row, i) => {
      const was = frac(base.byCounty[i]), now = frac(r.byCounty[i]);
      row.children[1].children[0].style.transform = `scaleX(${was / TOP})`;
      row.children[1].children[1].style.transform = `scaleX(${now / TOP})`;
      row.children[2].textContent = Math.abs(was - now) < .05 ? `${was.toFixed(1)}%, no change` : `${was.toFixed(1)}% to ${now.toFixed(1)}%`;
    });
    const aided = counties.map(() => 0);
    r.after.forEach(h => { aided[h.county] += h.aided; });
    $("table").innerHTML = `<caption class="sr">Results by county, today and under your plan</caption><thead><tr>${["County", "Median rent", "Renter households", "Over 30% today", "Over 30%, your plan", "Over 50% today", "Over 50%, your plan", "Get aid"].map(x => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${counties.map((c, i) => {
      const b = base.byCounty[i], n = r.byCounty[i];
      return `<tr><th scope="row">${c.name}</th><td>$${num(c.rent)}</td>${[n.renters, b.over, n.over, b.severe, n.severe, aided[i]].map(x => `<td>${about(x)}</td>`).join("")}</tr>`;
    }).join("")}</tbody>`;
  }

  function drawPeople(r) {
    const homes = counties.reduce((s, c) => s + c.households, 0), rows = [
      ["Renters", helpedBy(r) > 50 ? `${about(helpedBy(r))} helped` : "", `${helpedBy(r) > 50 ? "These households no longer pay over 30% of income on rent. " : ""}About ${about(r.severe)} would still pay over 50%, compared with ${about(base.severe)} today.${r.rentSaved ? ` Lower rents save all renters ${money(r.rentSaved)}.` : ""}`],
      ["Landlords", r.rentSaved ? `${money(r.rentSaved)} less` : "", r.rentSaved ? "Less rent collected on today's rentals. Owners of new buildings would gain tenants." : "Rents stay the same in this plan. Aid goes toward rent that tenants already owe."],
      ["Employers", r.payCost ? `${money(r.payCost)} more` : "", r.payCost ? "Higher pay for workers. Some employers may raise prices or hire less, which is not counted." : "This plan does not change pay."],
      ["Taxpayers", r.aidCost ? `${money(r.aidCost)} more` : "", r.aidCost ? `The cost of rental aid. It equals $${num(r.aidCost / homes)} for every household in the 11 counties, though federal taxes from elsewhere could cover much of it.` : "This plan has no rental aid to pay for."],
      ["Homeowners", "Not estimated", plan.homes ? `About ${about(r.homes)} new homes could change home values, traffic and school enrollment.` : "This plan adds no homes."]
    ];
    $("people").innerHTML = rows.map(([who, what, why]) =>
      `<div><dt>${who}</dt><dd class="what${what && what !== "Not estimated" ? "" : " none"}">${what || "No change"}</dd><dd>${why}</dd></div>`).join("");
  }

  function sentence(r) {
    const parts = [];
    if (plan.aid) parts.push(`rental aid for ${num(r.aided)} households, ${plan.target === "closest" ? "smallest gaps" : "lowest incomes"} first`);
    if (plan.homes) parts.push(`${plan.homes}% more homes, about ${about(r.homes)}`);
    if (plan.wages) parts.push(`${plan.wages}% higher pay for lower earners`);
    if (!parts.length) return `With no new plan, an estimated ${share(base.over, base.renters)} of metro Atlanta renter households pay over 30% of income on rent, and ${share(base.severe, base.renters)} pay over 50%.`;
    return `My plan: ${parts.join("; ")}. The estimate: the share of renters paying over 30% of income goes from ${share(base.over, base.renters)} to ${share(r.over, r.renters)}. The share paying over 50% goes from ${share(base.severe, base.renters)} to ${share(r.severe, r.renters)}. Public cost: ${money(r.aidCost)} a year.`;
  }

  function draw() {
    const r = run(plan);
    for (const k of ["aid", "homes", "wages"]) $(k).style.setProperty("--p", `${100 * plan[k] / Site.LIMITS[k]}%`);
    $("aid-v").textContent = !plan.aid ? "None" : r.aided < plan.aid - 1 ? `${about(r.aided)} households, everyone eligible` : `${num(plan.aid)} households`;
    $("homes-v").textContent = plan.homes ? `${plan.homes}%, about ${about(r.homes)}` : "None";
    $("wages-v").textContent = plan.wages ? `${plan.wages}%` : "None";
    for (const k of ["aid", "homes", "wages"]) $(k).setAttribute("aria-valuetext", $(`${k}-v`).textContent);
    $("paycost").textContent = plan.wages ? `Employers would pay about ${money(r.payCost)} more a year. That is not in the public cost.` : "";
    all("[data-preset]").forEach(b => b.setAttribute("aria-pressed", same(plan, PRESETS[b.dataset.preset].plan)));
    drawResults(r); drawBill(); drawPlace(r); drawPeople(r);
    $("summary").textContent = sentence(r);
  }
  function change() { when = "plan"; linked = false; Site.save(plan, bill); draw(); }

  $("plan").addEventListener("submit", e => e.preventDefault());
  $("plan").addEventListener("input", e => {
    const t = e.target;
    if (t.name === "target") plan.target = t.value;
    else if (t.name === "response") plan.response = +t.value;
    else plan[t.id] = +t.value;
    change();
  });
  $("presets").addEventListener("click", e => {
    const k = e.target.dataset.preset;
    if (k) { plan = { ...PRESETS[k].plan }; bill = ""; setInputs(); change(); }
  });
  $("measure").addEventListener("click", e => { if (e.target.dataset.measure) { measure = e.target.dataset.measure; draw(); } });
  $("when").addEventListener("click", e => { if (e.target.dataset.when) { when = e.target.dataset.when; draw(); } });
  $("dots").addEventListener("click", e => { const i = map.nearest(e.offsetX, e.offsetY); if (i >= 0) choose(i); });
  $("county").addEventListener("change", () => { const l = lineup[+$("county").value]; choose(l[l.length >> 2]); });
  all("[data-step]").forEach(b => b.addEventListener("click", () => {
    const line = lineup[picked], jump = Math.max(1, Math.round(line.length / 20));
    choose(line[Math.max(0, Math.min(line.length - 1, line.indexOf(chosen) + jump * b.dataset.step))]);
  }));

  async function copy(button, text) {
    const label = button.textContent;
    let said = "Copied";
    try { await navigator.clipboard.writeText(text); } catch { said = "Couldn't copy"; $("by-hand").hidden = false; $("by-hand").value = text; $("by-hand").select(); }
    button.textContent = $("copied").textContent = said;
    setTimeout(() => { button.textContent = label; $("copied").textContent = ""; }, 2500);
  }
  const link = () => location.href.split("#")[0] + Site.toLink(plan);
  $("share").addEventListener("click", () => { if ($("share").textContent !== "Copied") copy($("share"), link()); });
  $("copy").addEventListener("click", () => { if ($("copy").textContent !== "Copied") copy($("copy"), $("summary").textContent); });
  // Pasting a shared link while this page is already open.
  addEventListener("hashchange", () => {
    if (!Site.fromLink(location.hash)) return;
    ({ plan, bill, linked } = Site.load());
    setInputs(); draw();
  });

  chosen = lineup[picked][lineup[picked].length >> 2];
  setInputs();
  draw();
}
